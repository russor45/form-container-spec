/** Close requests, guards and the state machine (§4, §8). */
import type { CloseStartHandler, Position, SpecProps, SubmitResult } from '../adapter.js'
import type { Context, Harness, HarnessOptions } from '../context.js'
import { deferred, settle, sleep } from '../dom.js'
import { content, field, fixtureButton } from '../fixtures.js'
import { el } from '../nodes.js'

const POSITIONED = ['center', 'left', 'right', 'top', 'bottom'] as const
const ALL: Position[] = [...POSITIONED, 'inline']

export function lifecycle(ctx: Context): void {
  const { req, expect, vi, userEvent, adapter, wait } = ctx
  const { capabilities } = adapter

  const escape = async (): Promise<void> => void (await userEvent.keyboard('{Escape}'))

  const requested = async (h: Harness, reason: string): Promise<void> => {
    await vi.waitFor(() => expect(h.openChange).toHaveBeenCalled(), wait)
    expect(h.openChange.mock.calls).toEqual([[false, { reason }]])
  }

  const closeButton = (): HarnessOptions['slots'] => ({
    header: (data) => [
      el('h2', { id: data.titleId ?? '' }, 'Fixture title'),
      fixtureButton('close', () => data.requestClose('close-button')),
    ],
  })

  // ── Close reasons ──────────────────────────────────────────────────
  req('FCS-4-close-reasons', 'MUST', 'cancel from the default footer', async () => {
    const h = await ctx.open()
    await userEvent.click(h.cancelButton())
    await requested(h, 'cancel')
    await h.closed()
    expect(h.shown()).toBe(false)
  })

  req('FCS-7-actions-consumer', 'MUST', "requestClose('cancel')", async () => {
    const h = await ctx.open()
    h.actions.requestClose('cancel')
    await requested(h, 'cancel')
  })

  req('FCS-7-actions-consumer', 'MUST', "requestClose('close-button')", async () => {
    const h = await ctx.open()
    h.actions.requestClose('close-button')
    await requested(h, 'close-button')
  })

  req('FCS-4-close-reasons', 'MUST', 'close-button from a header control', async () => {
    const h = await ctx.open({ slots: closeButton() })
    await userEvent.click(h.fixture('close'))
    await requested(h, 'close-button')
    await h.closed()
  })

  for (const position of POSITIONED) {
    req('FCS-10-escape-closes', 'MUST', position, async () => {
      const h = await ctx.open({ position })
      await escape()
      await requested(h, 'escape')
      await h.closed()
      expect(h.shown()).toBe(false)
    })
  }

  req('FCS-10-escape-closes', 'MUST', 'inline: not a close request', async () => {
    const h = await ctx.open({ position: 'inline', slots: { content: content(field('Name', 'name')) } })
    h.control('name')!.focus()
    await escape()
    await h.expectStillOpen()
    expect(h.openChange).not.toHaveBeenCalled()
  })

  for (const position of ['center', 'right'] as const) {
    req('FCS-8-outside-reason', 'MUST', position, async () => {
      const h = await ctx.open({ position })
      await h.clickOutside()
      if (capabilities.outsideInteractionCloses) {
        await requested(h, 'outside')
      } else {
        await h.expectStillOpen()
        expect(h.openChange).not.toHaveBeenCalled()
      }
    })
  }

  req('FCS-4-default-prevent-close', 'MUST', async () => {
    const h = await ctx.open()
    h.type('name', 'Grace')
    h.actions.requestClose('cancel')
    await requested(h, 'cancel')
  })

  req('FCS-8-close-request', 'MUST', 'a clean form with preventCloseWhenDirty', async () => {
    const h = await ctx.open({ props: { preventCloseWhenDirty: true } })
    h.actions.requestClose('cancel')
    await requested(h, 'cancel')
  })

  // ── Control model ──────────────────────────────────────────────────
  const requests: Array<[string, (h: Harness) => Promise<void> | void]> = [
    // Forced: an implementation may disable the button while it rejects close requests.
    ['cancel', (h) => userEvent.click(h.cancelButton(), { force: true })],
    ['Escape', escape],
    ...(capabilities.outsideInteractionCloses
      ? [['outside interaction', (h: Harness) => h.clickOutside()] as [string, (h: Harness) => Promise<void>]]
      : []),
  ]

  for (const [name, request] of requests) {
    req('FCS-8-controlled-visibility', 'MUST', name, async () => {
      const h = await ctx.open({ applyOpenChange: false })
      await request(h)
      await vi.waitFor(() => expect(h.openChange).toHaveBeenCalledTimes(1), wait)
      await h.expectStillOpen()
      expect(h.closeComplete).not.toHaveBeenCalled()
    })
  }

  req('FCS-8-stays-usable', 'MUST', async () => {
    const h = await ctx.open({ applyOpenChange: false, props: { closeOnSuccess: false } })
    h.actions.requestClose('cancel')
    await requested(h, 'cancel')
    h.control('name').focus()
    await userEvent.keyboard('x')
    expect(h.state().isDirty).toBe(true)
    for (let i = 1; i <= 2; i++) {
      h.form().requestSubmit()
      await vi.waitFor(() => expect(h.submit).toHaveBeenCalledTimes(i), wait)
      await h.settledWith('success')
    }
  })

  req('FCS-8-never-open-true', 'MUST', async () => {
    const h = await ctx.open()
    h.actions.requestClose('cancel')
    await h.closed()
    await h.update({ open: true })
    await h.opened()
    h.form().requestSubmit()
    await h.closed(2)
    expect(h.openChange.mock.calls.map((call) => call[0])).toEqual([false, false])
  })

  req('FCS-8-consumer-close-unguarded', 'MUST', async () => {
    const h = await ctx.open({ props: { preventCloseWhenDirty: true, onCloseStart: () => false } })
    h.type('name', 'Grace')
    await h.update({ open: false })
    await h.closed()
    expect(h.shown()).toBe(false)
    expect(h.closeStart).not.toHaveBeenCalled()
    expect(h.openChange).not.toHaveBeenCalled()
  })

  // ── Dirty guard ────────────────────────────────────────────────────
  const guarded: Array<[string, (h: Harness) => Promise<void> | void]> = [
    ...requests,
    ['Escape twice', async () => {
      await escape()
      await escape()
    }],
    ['requestClose from the consumer', (h) => h.actions.requestClose('close-button')],
    ['requestClose from a slot', (h) => h.slot().requestClose('cancel')],
  ]

  async function dirtyGuarded(request: (h: Harness) => Promise<void> | void) {
    const h = await ctx.open({ props: { preventCloseWhenDirty: true, onCloseStart: () => true } })
    h.control('name').focus()
    await userEvent.keyboard('x')
    await h.flush()
    await request(h)
    await h.expectStillOpen()
    return h
  }

  for (const [name, request] of guarded) {
    req('FCS-8-reject-dirty', 'MUST', name, async () => {
      const h = await dirtyGuarded(request)
      expect(h.openChange).not.toHaveBeenCalled()
      expect(h.closeStart).not.toHaveBeenCalled()
    })
  }

  req('FCS-7-request-close-guarded', 'MUST', 'preventCloseWhenDirty', async () => {
    const h = await dirtyGuarded((harness) => harness.actions.requestClose('cancel'))
    expect(h.openChange).not.toHaveBeenCalled()
  })

  req('FCS-8-reject-dismissal', 'MUST', 'repeated Escape on a dirty form', async () => {
    const h = await dirtyGuarded(async () => {
      for (let i = 0; i < 3; i++) await escape()
    })
    expect(h.shown()).toBe(true)
    expect(h.closeComplete).not.toHaveBeenCalled()
  })

  // ── onCloseStart ───────────────────────────────────────────────────
  req('FCS-8-close-start', 'MUST', async () => {
    const h = await ctx.open({ props: { onCloseStart: () => false } })
    await escape()
    await vi.waitFor(() => expect(h.closeStart).toHaveBeenCalledTimes(1), wait)
    h.actions.requestClose('close-button')
    await vi.waitFor(() => expect(h.closeStart).toHaveBeenCalledTimes(2), wait)
    expect(h.closeStart!.mock.calls).toEqual([['escape'], ['close-button']])
  })

  const answers = (values: Array<[string, () => unknown]>) =>
    values.map(([name, answer]) => [name, answer as CloseStartHandler] as const)

  for (const [name, onCloseStart] of answers([
    ['true', () => true],
    ['undefined', () => undefined],
    ['a string', () => 'x'],
    ['a promise of true', async () => true],
    ['a delayed true', () => sleep(50).then(() => true)],
  ])) {
    req('FCS-8-close-start-allow', 'MUST', name, async () => {
      const h = await ctx.open({ props: { onCloseStart } })
      h.actions.requestClose('cancel')
      await requested(h, 'cancel')
      await h.closed()
    })
  }

  for (const [name, onCloseStart] of answers([
    ['false', () => false],
    ['a throw', () => {
      throw new Error('veto')
    }],
    ['a promise of false', async () => false],
    ['a rejection', () => Promise.reject(new Error('veto'))],
  ])) {
    req('FCS-8-close-start-veto', 'MUST', name, async () => {
      const h = await ctx.open({ props: { onCloseStart } })
      await escape()
      await h.expectStillOpen()
      expect(h.openChange).not.toHaveBeenCalled()
      // Back in idle: the next request is asked again.
      h.actions.requestClose('cancel')
      await vi.waitFor(() => expect(h.closeStart).toHaveBeenCalledTimes(2), wait)
    })
  }

  async function confirming(props: Partial<SpecProps> = {}) {
    const answer = deferred<boolean>()
    const h = await ctx.open({ props: { ...props, onCloseStart: () => answer.promise } })
    h.actions.requestClose('cancel')
    await vi.waitFor(() => expect(h.closeStart).toHaveBeenCalledTimes(1), wait)
    await h.flush()
    return { h, answer }
  }

  for (const [name, request] of guarded) {
    req('FCS-8-reject-close-busy', 'MUST', `${name} while confirming`, async () => {
      const { h } = await confirming()
      await request(h)
      await h.expectStillOpen()
      expect(h.closeStart).toHaveBeenCalledTimes(1)
      expect(h.openChange).not.toHaveBeenCalled()
    })
  }

  req('FCS-8-late-answer', 'MUST', 'after the consumer closed', async () => {
    const { h, answer } = await confirming()
    await h.update({ open: false })
    await h.closed()
    answer.resolve(true)
    await sleep(100)
    expect(h.openChange).not.toHaveBeenCalled()
  })

  req('FCS-8-late-answer', 'MUST', 'after reopening', async () => {
    const { h, answer } = await confirming()
    await h.update({ open: false })
    await h.closed()
    await h.update({ open: true })
    await h.opened()
    answer.resolve(true)
    await sleep(100)
    expect(h.openChange).not.toHaveBeenCalled()
    await h.expectStillOpen()
  })

  req('FCS-8-late-answer', 'MUST', 'with a newer confirmation pending', async () => {
    const answers = [deferred<boolean>(), deferred<boolean>()]
    let asked = 0
    const h = await ctx.open({ props: { onCloseStart: () => answers[asked++]!.promise } })
    h.actions.requestClose('cancel')
    await vi.waitFor(() => expect(h.closeStart).toHaveBeenCalledTimes(1), wait)
    await h.update({ open: false })
    await h.closed()
    await h.update({ open: true })
    await h.opened()
    h.actions.requestClose('cancel')
    await vi.waitFor(() => expect(h.closeStart).toHaveBeenCalledTimes(2), wait)
    answers[0]!.resolve(true)
    await sleep(100)
    expect(h.openChange).not.toHaveBeenCalled()
    await h.expectStillOpen()
    // The newer confirmation is still pending, and its own answer applies.
    answers[1]!.resolve(true)
    await requested(h, 'cancel')
  })

  req('FCS-8-close-start-allow', 'MUST', 'after edits made while confirming', async () => {
    const { h, answer } = await confirming({ preventCloseWhenDirty: true })
    h.type('name', 'Grace')
    expect(h.state().isDirty).toBe(true)
    answer.resolve(true)
    await requested(h, 'cancel')
  })

  // ── Escape that is not a close request ─────────────────────────────
  const expectIgnored = async (h: Harness): Promise<void> => {
    await h.expectStillOpen()
    expect(h.openChange).not.toHaveBeenCalled()
  }

  for (const position of ['center', 'right'] as const) {
    req('FCS-8-escape-handled', 'MUST', `a content listener called preventDefault, ${position}`, async () => {
      let handled = 0
      const render = content(el('input', {
        name: 'search',
        'aria-label': 'Search',
        on: { keydown: (event) => {
          if ((event as KeyboardEvent).key !== 'Escape') return
          handled++
          event.preventDefault()
        } },
      }))
      const h = await ctx.open({ position, slots: { content: render } })
      h.control('search').focus()
      await escape()
      expect(handled, 'the content listener saw the key').toBe(1)
      await expectIgnored(h)
    })
  }

  const inner = (tag: string, attrs: Record<string, string | boolean>) =>
    content(el(tag, { 'data-fcs-id': 'inner', ...attrs } as never, el('input', { name: 'inner', 'aria-label': 'Inner' })))

  req('FCS-8-escape-handled', 'MUST', 'from an open popover in the content', async () => {
    const h = await ctx.open({ slots: { content: inner('div', { popover: 'manual' }) } })
    h.fixture('inner').showPopover()
    h.control('inner').focus()
    await escape()
    await expectIgnored(h)
  })

  req('FCS-8-escape-handled', 'MUST', 'from a nested dialog in the content', async () => {
    const h = await ctx.open({ slots: { content: inner('dialog', { open: true }) } })
    h.control('inner').focus()
    await escape()
    await expectIgnored(h)
  })

  // Neither a held key nor a composition can be produced with the browser driver's input,
  // so these events are dispatched.
  const dispatchEscape = async (init: KeyboardEventInit): Promise<void> => {
    const h = await ctx.open()
    h.control('name').focus()
    h.control('name').dispatchEvent(new KeyboardEvent('keydown', {
      key: 'Escape', code: 'Escape', bubbles: true, cancelable: true, composed: true, ...init,
    }))
    await expectIgnored(h)
  }

  req('FCS-8-escape-handled', 'MUST', 'a repeat from a held key', () => dispatchEscape({ repeat: true }))

  req('FCS-8-escape-handled', 'MUST', 'during an input method composition', () =>
    dispatchEscape({ isComposing: true }))

  req('FCS-7-request-close-closed', 'MUST', async () => {
    const h = await ctx.open({ props: { onCloseStart: () => true } })
    await h.update({ open: false })
    h.actions.requestClose('cancel')
    await h.closed()
    h.actions.requestClose('close-button')
    await sleep(100)
    expect(h.openChange).not.toHaveBeenCalled()
    expect(h.closeStart).not.toHaveBeenCalled()
  })

  // ── Opening and closing ────────────────────────────────────────────
  for (const position of ['center', 'inline'] as const) {
    req('FCS-8-initial-state', 'MUST', `mounted open, ${position}`, async () => {
      const h = await ctx.open({ position, props: { debounceMs: 50 } })
      await sleep(200)
      expect(h.openChange).not.toHaveBeenCalled()
      expect(h.closeComplete).not.toHaveBeenCalled()
      expect(h.dirtyChange).not.toHaveBeenCalled()
      expect(h.submit).not.toHaveBeenCalled()
      expect(h.state()).toEqual({ isDirty: false, isSubmitting: false, submitResult: null })
    })

    req('FCS-8-initial-state', 'MUST', `mounted closed, ${position}`, async () => {
      const h = await ctx.mount({ position, props: { open: false } })
      await sleep(300)
      expect(h.shown()).toBe(false)
      expect(h.openChange).not.toHaveBeenCalled()
      expect(h.closeComplete).not.toHaveBeenCalled()
      await h.update({ open: true })
      await h.opened()
    })
  }

  req('FCS-8-inline-removal', 'MUST', async () => {
    const h = await ctx.open({ position: 'inline' })
    const form = h.form()
    expect(h.host.contains(form)).toBe(true)
    await h.update({ open: false })
    await h.closed()
    await vi.waitFor(() => {
      expect(form.isConnected && form.checkVisibility(), 'the form is visible').toBe(false)
      expect(h.host.getBoundingClientRect().height, 'height left in the flow').toBe(0)
      expect(ctx.page.getByRole('form').elements(), 'forms in the accessibility tree').toEqual([])
    }, wait)
  })

  for (const position of ['center', 'bottom', 'inline'] as const) {
    req('FCS-8-close-complete', 'MUST', position, async () => {
      const h = await ctx.open({ position })
      for (let cycle = 1; cycle <= 2; cycle++) {
        await h.update({ open: false })
        await h.closed(cycle)
        await sleep(300)
        expect(h.closeComplete).toHaveBeenCalledTimes(cycle)
        await h.update({ open: true })
        await h.opened()
      }
    })
  }

  const values = content(
    field('Name', 'name', { value: 'Ada' }),
    el('input', { type: 'checkbox', name: 'agree', 'aria-label': 'Agree' }),
  )

  for (const position of ['center', 'inline'] as const) {
    for (const immediate of [false, true]) {
      const detail = `${position}, reopened ${immediate ? 'before onCloseComplete' : 'after closing'}`
      req('FCS-8-values-between-openings', 'MUST', detail, async () => {
        const h = await ctx.open({ position, slots: { content: values } })
        h.type('name', 'Grace')
        h.control('agree').click()
        await h.update({ open: false })
        if (!immediate) await h.closed()
        await h.update({ open: true })
        await h.opened()
        await vi.waitFor(() => expect(h.control('name').value).toBe('Ada'), wait)
        expect(h.control('agree').checked).toBe(false)
        expect(h.state().isDirty).toBe(false)
        h.type('name', 'Ada')
        expect(h.state().isDirty, 'the baseline is the initial values').toBe(false)
      })
    }
  }

  req('FCS-8-open-resets-state', 'MUST', async () => {
    const result: SubmitResult = { status: 'error', errors: { global: ['No'] } }
    const h = await ctx.open({ props: { onSubmit: () => result } })
    h.type('name', 'Grace')
    h.form().requestSubmit()
    await h.settledWith('error')
    await h.update({ open: false })
    await h.closed()
    await h.update({ open: true })
    await h.opened()
    expect(h.state()).toEqual({ isDirty: false, isSubmitting: false, submitResult: null })
  })

  for (const position of ALL) {
    req('FCS-10-state-machine', 'MUST', position, async () => {
      const answers = [false, true]
      const h = await ctx.open({
        position,
        props: { onCloseStart: () => answers.shift()!, onSubmit: () => ({ status: 'blocked', reason: 'No' }) },
      })
      h.type('name', 'Grace')
      h.form().requestSubmit()
      await h.settledWith('blocked')
      expect(h.state().isDirty).toBe(true)
      await userEvent.click(h.cancelButton())
      await settle()
      expect(h.openChange).not.toHaveBeenCalled()
      await userEvent.click(h.cancelButton())
      await requested(h, 'cancel')
      await h.closed()
      expect(h.shown()).toBe(false)
    })
  }
}
