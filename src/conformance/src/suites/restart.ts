/** Restart while open (§4, §7, §8 #14, §8.1 Focus on Restart). */
import type { SpecProps, SubmitHandler, SubmitResult } from '../adapter.js'
import type { Context, Harness, HarnessOptions } from '../context.js'
import { deferred, settle, sleep } from '../dom.js'
import { content, field } from '../fixtures.js'
import { el } from '../nodes.js'

export function restart(ctx: Context): void {
  const { req, expect, vi, wait } = ctx

  const values = content(
    field('Name', 'name', { value: 'Ada' }),
    field('Email', 'email'),
    el('input', { type: 'checkbox', name: 'agree', 'aria-label': 'Agree' }),
  )

  const open = (props: Partial<SpecProps> = {}, options: Omit<HarnessOptions, 'props'> = {}) =>
    ctx.open({
      slots: { content: values },
      ...options,
      props: { formKey: 'a', closeOnSuccess: false, ...props },
    })

  /** The two ways to restart (#14). */
  const triggers: Array<[string, (h: Harness) => Promise<void>]> = [
    ['a formKey change', (h) => h.update({ formKey: 'b' })],
    ['restart()', async (h) => {
      h.actions.restart()
      await h.flush()
    }],
  ]

  /** Waits until the restarted content shows its initial values again. */
  async function restarted(h: Harness): Promise<void> {
    await vi.waitFor(() => {
      expect(h.control('name').value).toBe('Ada')
      expect(h.state().isDirty).toBe(false)
    }, wait)
    await h.flush()
    await settle()
  }

  function pendingSubmits() {
    const submissions: Array<ReturnType<typeof deferred<void | SubmitResult>>> = []
    const onSubmit: SubmitHandler = () => {
      const submission = deferred<void | SubmitResult>()
      submissions.push(submission)
      return submission.promise
    }
    return { onSubmit, submissions }
  }

  async function submitting(h: Harness): Promise<void> {
    h.form().requestSubmit()
    await vi.waitFor(() => expect(h.state().isSubmitting).toBe(true), wait)
    await h.flush()
    await settle()
  }

  async function confirming() {
    const answers: Array<ReturnType<typeof deferred<boolean>>> = []
    const h = await open({
      onCloseStart: () => {
        const answer = deferred<boolean>()
        answers.push(answer)
        return answer.promise
      },
    })
    h.type('name', 'Grace')
    h.actions.requestClose('cancel')
    await vi.waitFor(() => expect(h.closeStart).toHaveBeenCalled(), wait)
    await h.flush()
    return { h, answers }
  }

  /** Brings an open container, dirty from a user edit, into the given state. */
  const states: Array<[string, () => Promise<Harness>]> = [
    ['idle', async () => {
      const h = await open()
      h.type('name', 'Grace')
      return h
    }],
    ['submitting', async () => {
      const { onSubmit } = pendingSubmits()
      const h = await open({ onSubmit })
      h.type('name', 'Grace')
      await submitting(h)
      return h
    }],
    ['confirmingClose', async () => (await confirming()).h],
  ]

  // ── Triggers ───────────────────────────────────────────────────────
  for (const [trigger, run] of triggers) {
    for (const [state, reach] of states) {
      req('FCS-8-restart-trigger', 'MUST', `${trigger} in ${state}`, async () => {
        const h = await reach()
        await run(h)
        await restarted(h)
        expect(h.state()).toEqual({ isDirty: false, isSubmitting: false, submitResult: null })
        const before = h.submit.mock.calls.length
        h.form().requestSubmit()
        await vi.waitFor(() => expect(h.submit, 'idle again').toHaveBeenCalledTimes(before + 1), wait)
      })
    }
  }

  req('FCS-8-restart-trigger', 'MUST', 'restart() from a slot', async () => {
    const h = await open()
    h.type('name', 'Grace')
    h.slot().restart()
    await restarted(h)
  })

  req('FCS-8-restart-trigger', 'MUST', 'an unchanged formKey does not restart', async () => {
    const h = await open({ formKey: 1 })
    h.type('name', 'Grace')
    await h.update({ formKey: 1 })
    await sleep(50)
    expect(h.control('name').value).toBe('Grace')
    expect(h.state().isDirty).toBe(true)
  })

  req('FCS-8-restart-trigger', 'MUST', 'formKey values are compared with Object.is', async () => {
    const h = await open({ formKey: 1 })
    h.type('name', 'Grace')
    await h.update({ formKey: '1' })
    await restarted(h)
  })

  // ── What a restart resets ──────────────────────────────────────────
  for (const position of ['center', 'inline'] as const) {
    req('FCS-8-restart-values', 'MUST', position, async () => {
      const h = await open(
        { onSubmit: () => ({ status: 'error', errors: { global: ['No'] } }) },
        { position },
      )
      h.type('name', 'Grace')
      h.control('agree').click()
      h.form().requestSubmit()
      await h.settledWith('error')
      await h.update({ formKey: 'b' })
      await restarted(h)
      expect(h.control('agree').checked).toBe(false)
      expect(h.state().submitResult).toBeNull()
      h.type('name', 'Ada')
      expect(h.state().isDirty, 'the baseline is the initial values').toBe(false)
      h.type('name', 'Linus')
      expect(h.state().isDirty).toBe(true)
    })
  }

  // A focused field with an uncommitted edit can fire `change` as the restart removes it.
  for (const [trigger, run] of triggers) {
    req('FCS-8-restart-values', 'MUST', `events the restart causes are not value changes, ${trigger}`, async () => {
      const h = await open({ debounceMs: 50 })
      const input = h.control('name')
      input.focus()
      input.setSelectionRange(input.value.length, input.value.length)
      await ctx.userEvent.keyboard('x')
      expect(input.value).toBe('Adax')
      expect(document.activeElement, 'the field keeps focus').toBe(input)
      await vi.waitFor(() => expect(h.dirtyChange).toHaveBeenCalledWith(true), wait)
      const before = h.dirtyChange.mock.calls.length
      await run(h)
      await restarted(h)
      await sleep(200)
      expect(h.state().isDirty).toBe(false)
      expect(h.control('name').value, 'the field shows its initial value').toBe('Ada')
      expect(h.dirtyChange.mock.calls.slice(before), 'only false after the restart').toEqual([[false]])
    })
  }

  for (const [trigger, run] of triggers) {
    req('FCS-8-restart-dirty-notify', 'MUST', `onDirtyChange(false) at once, ${trigger}`, async () => {
      const h = await open({ debounceMs: 600 })
      h.type('name', 'Grace')
      await vi.waitFor(() => expect(h.dirtyChange).toHaveBeenCalledWith(true), wait)
      const started = performance.now()
      await run(h)
      await vi.waitFor(() => expect(h.dirtyChange.mock.calls).toEqual([[true], [false]]), wait)
      expect(h.dirtyLog[1]!.at - started, 'without waiting for debounceMs').toBeLessThan(500)
    })

    req('FCS-8-restart-dirty-notify', 'MUST', `a pending notification is cancelled, ${trigger}`, async () => {
      const h = await open({ debounceMs: 200 })
      h.type('name', 'Grace')
      await run(h)
      await sleep(500)
      expect(h.dirtyChange).not.toHaveBeenCalled()
    })
  }

  for (const settlement of ['resolves', 'rejects'] as const) {
    req('FCS-8-restart-submission', 'MUST', `a discarded submission ${settlement}`, async () => {
      const { onSubmit, submissions } = pendingSubmits()
      const h = await open({ onSubmit, closeOnSuccess: true })
      await submitting(h)
      await h.update({ formKey: 'b' })
      await restarted(h)
      expect(h.state().isSubmitting).toBe(false)
      const input = h.control('name')
      input.focus()
      input.setSelectionRange(input.value.length, input.value.length)
      await ctx.userEvent.keyboard('x')
      expect(input.value, 'editing is possible').toBe('Adax')
      if (settlement === 'resolves') submissions[0]!.resolve({ status: 'success' })
      else submissions[0]!.reject(new Error('late failure'))
      await sleep(100)
      expect(h.state()).toEqual({ isDirty: true, isSubmitting: false, submitResult: null })
      expect(h.openChange).not.toHaveBeenCalled()
      await h.expectStillOpen()
    })
  }

  req('FCS-8-restart-submission', 'MUST', 'only the new submission counts', async () => {
    const { onSubmit, submissions } = pendingSubmits()
    const h = await open({ onSubmit })
    await submitting(h)
    h.actions.restart()
    await restarted(h)
    await submitting(h)
    submissions[0]!.resolve({ status: 'error', errors: { global: ['Old'] } })
    await sleep(50)
    expect(h.state().isSubmitting).toBe(true)
    expect(h.state().submitResult).toBeNull()
    submissions[1]!.resolve({ status: 'blocked', reason: 'New' })
    await h.settledWith('blocked')
  })

  req('FCS-8-restart-confirming', 'MUST', 'a pending answer is ignored', async () => {
    const { h, answers } = await confirming()
    await h.update({ formKey: 'b' })
    await restarted(h)
    answers[0]!.resolve(true)
    await sleep(50)
    expect(h.openChange).not.toHaveBeenCalled()
    h.actions.requestClose('cancel')
    await vi.waitFor(() => expect(h.closeStart).toHaveBeenCalledTimes(2), wait)
    answers[1]!.resolve(true)
    await h.closed()
  })

  for (const [trigger, run] of triggers) {
    req('FCS-8-restart-no-callbacks', 'MUST', trigger, async () => {
      const h = await open()
      h.type('name', 'Grace')
      await run(h)
      await restarted(h)
      await sleep(300)
      expect(h.openChange).not.toHaveBeenCalled()
      expect(h.closeComplete).not.toHaveBeenCalled()
    })
  }

  // ── When it is not a restart ───────────────────────────────────────
  for (const [trigger, run] of triggers) {
    req('FCS-8-restart-inactive', 'MUST', `${trigger} while closing`, async () => {
      const h = await open()
      await h.update({ open: false })
      await run(h)
      await h.closed()
      await sleep(200)
      expect(h.closeComplete).toHaveBeenCalledTimes(1)
      expect(h.shown()).toBe(false)
    })

    req('FCS-8-restart-inactive', 'MUST', `${trigger} while closed`, async () => {
      const h = await open({ onSubmit: () => ({ status: 'blocked', reason: 'No' }) })
      h.form().requestSubmit()
      await h.settledWith('blocked')
      await h.update({ open: false })
      await h.closed()
      await run(h)
      await sleep(200)
      expect(h.state().submitResult?.status, 'nothing is reset').toBe('blocked')
      expect(h.shown()).toBe(false)
      expect(h.openChange).not.toHaveBeenCalled()
      expect(h.closeComplete).toHaveBeenCalledTimes(1)
    })
  }

  // Positioned, because only there must an opening move focus.
  req('FCS-8-restart-inactive', 'MUST', 'a key change with the opening is one opening', async () => {
    const h = await ctx.mount({
      props: { open: false, formKey: 'a' },
      slots: { content: content(field('First', 'first')) },
    })
    h.opener.focus()
    await h.update({ open: true, formKey: 'b' })
    await vi.waitFor(() => expect(h.dialog()?.contains(document.activeElement)).toBe(true), wait)
    expect(h.openChange).not.toHaveBeenCalled()
  })

  req('FCS-8-restart-inactivity', 'MUST', 'a running timer stops', async () => {
    const h = await open({ dirtyInactivityMs: 200, onDirtyInactivity: () => {} })
    h.type('name', 'Grace')
    h.actions.restart()
    await sleep(600)
    expect(h.inactivity).not.toHaveBeenCalled()
  })

  // ── Focus (§8.1, Focus on Restart) ─────────────────────────────────
  const autofocused = content(field('Name', 'name', { value: 'Ada' }), field('Second', 'second', { autofocus: true }))

  for (const [trigger, run] of triggers) {
    req('FCS-8.1-restart-focus', 'MUST', `focus outside stays, ${trigger}`, async () => {
      const h = await open({}, { position: 'inline', slots: { content: autofocused } })
      h.type('name', 'Grace')
      h.opener.focus()
      await run(h)
      await restarted(h)
      await sleep(100)
      expect(document.activeElement).toBe(h.opener)
    })

    req('FCS-8.1-restart-focus', 'MUST', `focus in the content stays inside a dialog, ${trigger}`, async () => {
      const h = await open()
      h.control('email').focus()
      await run(h)
      await sleep(200)
      expect(h.dialog()!.contains(document.activeElement)).toBe(true)
      expect(document.activeElement?.isConnected).toBe(true)
    })
  }

  req('FCS-8.1-restart-focus', 'MUST', 'focus held during a submission stays inside a dialog', async () => {
    const { onSubmit } = pendingSubmits()
    const h = await open({ onSubmit })
    h.control('name').focus()
    await submitting(h)
    h.actions.restart()
    await restarted(h)
    await sleep(100)
    expect(h.dialog()!.contains(document.activeElement)).toBe(true)
  })

  for (const position of ['center', 'inline'] as const) {
    req('FCS-8.1-restart-focus-default', 'SHOULD', `from the content, ${position}`, async () => {
      const h = await open({}, { position })
      const before = h.control('email')
      before.focus()
      await h.update({ formKey: 'b' })
      await restarted(h)
      // An implementation that keeps the element keeps its focus.
      await vi.waitFor(() =>
        expect(document.activeElement).toBe(before.isConnected ? before : h.control('name')), wait)
    })

    req('FCS-8.1-restart-focus-default', 'SHOULD', `held during a submission, ${position}`, async (test) => {
      const { onSubmit } = pendingSubmits()
      const h = await open({ onSubmit }, { position })
      h.control('name').focus()
      await ctx.userEvent.keyboard('{Enter}')
      await vi.waitFor(() => expect(h.state().isSubmitting).toBe(true), wait)
      await h.flush()
      await settle()
      if (!h.host.contains(document.activeElement) && !h.dialog()) {
        test.skip('the inline container does not hold focus during a submission')
      }
      h.actions.restart()
      await restarted(h)
      await vi.waitFor(() => expect(document.activeElement).toBe(h.control('name')), wait)
    })
  }

  req('FCS-8.1-focus-return', 'SHOULD', 'after a restart', async () => {
    const h = await open()
    h.control('email').focus()
    h.actions.restart()
    await restarted(h)
    await sleep(100)
    h.actions.requestClose('cancel')
    await h.closed()
    await vi.waitFor(() => expect(document.activeElement).toBe(h.opener), wait)
  })
}
