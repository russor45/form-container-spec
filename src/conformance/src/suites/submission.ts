/** The submission contract and the submitting state (§6, §8). */
import type { SlotRenderer, SubmitHandler, SubmitResult } from '../adapter.js'
import type { Context, Harness } from '../context.js'
import { deferred, settle, sleep } from '../dom.js'
import { content, defaultContent, field, fixtureButton } from '../fixtures.js'
import { el } from '../nodes.js'

const failure: SubmitResult = { status: 'error', errors: { global: ['It failed'] } }

/** A submit handler whose submissions the test settles. */
function pendingSubmits() {
  const submissions: Array<ReturnType<typeof deferred<void | SubmitResult>>> = []
  const onSubmit: SubmitHandler = () => {
    const submission = deferred<void | SubmitResult>()
    submissions.push(submission)
    return submission.promise
  }
  return { onSubmit, submissions }
}

export function submission(ctx: Context): void {
  const { req, expect, vi, userEvent, adapter, wait } = ctx
  const { capabilities } = adapter

  const submitting = async (h: Harness): Promise<void> => {
    h.form().requestSubmit()
    await vi.waitFor(() => expect(h.state().isSubmitting).toBe(true), wait)
    await h.flush()
    await settle()
  }

  const submitted = async (h: Harness): Promise<Record<string, unknown>> => {
    await vi.waitFor(() => expect(h.submit).toHaveBeenCalledTimes(1), wait)
    return h.submit.mock.calls[0]![0] as Record<string, unknown>
  }

  const entries = (form: HTMLFormElement) => [...new FormData(form).entries()]

  // ── Triggers and native submission ─────────────────────────────────
  const triggers: Array<[string, (h: Harness) => Promise<void> | void]> = [
    ['submit button', (h) => userEvent.click(h.submitButton())],
    ['Enter in a field', async (h) => {
      h.control('name').focus()
      await userEvent.keyboard('{Enter}')
    }],
    ['requestSubmit()', (h) => h.form().requestSubmit()],
  ]

  for (const position of ['center', 'inline'] as const) {
    for (const [name, trigger] of triggers) {
      req('FCS-8-submit', 'MUST', `${name}, ${position}`, async () => {
        const h = await ctx.open({ position, props: { closeOnSuccess: false } })
        await trigger(h)
        await submitted(h)
        await sleep(50)
        expect(h.submit).toHaveBeenCalledTimes(1)
        expect(h.nativeSubmits).toEqual([{ defaultPrevented: true }])
      })
    }
  }

  req('FCS-8-native-submission', 'MUST', 'while submitting', async () => {
    const { onSubmit } = pendingSubmits()
    const h = await ctx.open({ props: { onSubmit } })
    await submitting(h)
    h.form().requestSubmit()
    expect(h.nativeSubmits).toEqual([{ defaultPrevented: true }, { defaultPrevented: true }])
  })

  req('FCS-8-ignore-submit', 'MUST', 'while submitting', async () => {
    const { onSubmit } = pendingSubmits()
    const h = await ctx.open({ props: { onSubmit } })
    await submitting(h)
    h.form().requestSubmit()
    await sleep(50)
    expect(h.submit).toHaveBeenCalledTimes(1)
  })

  async function confirming() {
    const answer = deferred<boolean>()
    const h = await ctx.open({ props: { onCloseStart: () => answer.promise } })
    h.actions.requestClose('cancel')
    await vi.waitFor(() => expect(h.closeStart).toHaveBeenCalled(), wait)
    await h.flush()
    return h
  }

  req('FCS-8-native-submission', 'MUST', 'while confirming a close', async () => {
    const h = await confirming()
    h.form().requestSubmit()
    expect(h.nativeSubmits).toEqual([{ defaultPrevented: true }])
  })

  req('FCS-8-ignore-submit', 'MUST', 'while confirming a close', async () => {
    const h = await confirming()
    h.form().requestSubmit()
    await sleep(50)
    expect(h.submit).not.toHaveBeenCalled()
  })

  req('FCS-8-native-submission', 'MUST', 'while closing', async (test) => {
    const h = await ctx.open()
    const form = h.form()
    const updated = h.update({ open: false })
    await updated
    if (!form.isConnected) test.skip('the form leaves the document as soon as the container closes')
    form.requestSubmit()
    expect(h.nativeSubmits).toEqual([{ defaultPrevented: true }])
  })

  req('FCS-8-ignore-submit', 'MUST', 'while closing', async () => {
    const h = await ctx.open()
    const form = h.form()
    await h.update({ open: false })
    if (form.isConnected) form.requestSubmit()
    await sleep(50)
    expect(h.submit).not.toHaveBeenCalled()
  })

  // ── Submit data ────────────────────────────────────────────────────
  const checkbox = (name: string, value: string, checked: boolean) =>
    el('input', { type: 'checkbox', name, value, checked, 'aria-label': `${name} ${value}` })
  const select = (name: string, selected: string[]) =>
    el('select', { name, multiple: true, 'aria-label': name },
      ...['x', 'y', 'z'].map((value) => el('option', { value, selected: selected.includes(value) }, value)))

  async function dataFrom(render: SlotRenderer, before?: (h: Harness) => unknown) {
    const h = await ctx.open({ slots: { content: render }, props: { closeOnSuccess: false } })
    await before?.(h)
    h.form().requestSubmit()
    return submitted(h)
  }

  req('FCS-6-data-single', 'MUST', async () => {
    const data = await dataFrom(content(
      field('One', 'one', { value: '1' }),
      field('Blank', 'blank'),
      checkbox('solo', 'a', true),
      checkbox('solo', 'b', false),
    ))
    expect(data.one).toBe('1')
    expect(data.blank).toBe('')
    expect(data.solo).toBe('a')
  })

  req('FCS-6-data-array', 'MUST', async () => {
    const data = await dataFrom(content(
      field('First tag', 'tag', { value: 'b' }),
      field('Second tag', 'tag', { value: 'a' }),
      checkbox('colour', 'red', true),
      checkbox('colour', 'blue', true),
      select('many', ['x', 'z']),
    ))
    expect(data.tag).toEqual(['b', 'a'])
    expect(data.colour).toEqual(['red', 'blue'])
    expect(data.many).toEqual(['x', 'z'])
  })

  req('FCS-6-data-absent', 'MUST', async () => {
    const data = await dataFrom(content(
      field('One', 'one', { value: '1' }),
      checkbox('none', 'a', false),
      checkbox('none', 'b', false),
      select('empty', []),
    ))
    expect(Object.keys(data)).toEqual(['one'])
  })

  req('FCS-6-data-formdata', 'MUST', 'disabled controls, submitter and files', async () => {
    const file = new File(['hello'], 'hello.txt', { type: 'text/plain', lastModified: 1000 })
    const render = content(
      field('One', 'one', { value: '1' }),
      field('Off', 'off', { value: 'no', disabled: true }),
      select('single', ['y']),
      el('input', { type: 'file', name: 'upload', 'aria-label': 'Upload' }),
      fixtureButton('named-submit', undefined, { type: 'submit', name: 'intent', value: 'publish' }),
    )
    const h = await ctx.open({ slots: { content: render }, props: { closeOnSuccess: false } })
    await userEvent.upload(h.control('upload'), file)
    await userEvent.click(h.fixture('named-submit'))
    const data = await submitted(h)
    expect(Object.keys(data).sort()).toEqual(['one', 'single', 'upload'])
    expect(data.single).toBe('y')
    expect(data.upload).toBeInstanceOf(File)
    expect((data.upload as File).name).toBe('hello.txt')
  })

  // ── Submit details ─────────────────────────────────────────────────
  const namedSubmit = content(
    field('Name', 'name', { value: 'Ada' }),
    fixtureButton('named-submit', undefined, { type: 'submit', name: 'intent', value: 'publish' }),
  )
  const submitters: Array<{
    detail: string
    render?: SlotRenderer
    submit: (h: Harness) => Promise<HTMLElement | null>
  }> = [
    {
      detail: 'a named custom submit button',
      render: namedSubmit,
      submit: async (h) => {
        const button = h.fixture('named-submit')
        await userEvent.click(button)
        return button
      },
    },
    {
      detail: "the default footer's submit button",
      submit: async (h) => {
        const button = h.submitButton()
        await userEvent.click(button)
        return button
      },
    },
    {
      detail: 'Enter in a field',
      submit: async (h) => {
        const button = h.submitButton()
        h.control('name').focus()
        await userEvent.keyboard('{Enter}')
        return button
      },
    },
    {
      detail: 'requestSubmit()',
      submit: async (h) => {
        h.form().requestSubmit()
        return null
      },
    },
  ]
  for (const { detail, render, submit } of submitters) {
    req('FCS-6-submit-details', 'MUST', detail, async () => {
      const h = await ctx.open({ slots: render ? { content: render } : {}, props: { closeOnSuccess: false } })
      const expected = await submit(h)
      await submitted(h)
      expect(h.submit.mock.calls[0]![1]?.submitter).toBe(expected)
    })
  }

  // ── Result handling ────────────────────────────────────────────────
  for (const [detail, onSubmit] of [
    ['returned', (() => undefined) as SubmitHandler],
    ['resolved', (async () => undefined) as SubmitHandler],
    ['null returned', (() => null) as unknown as SubmitHandler],
    ['null resolved', (async () => null) as unknown as SubmitHandler],
  ] as const) {
    req('FCS-6-undefined-success', 'MUST', detail, async () => {
      const h = await ctx.open({ props: { onSubmit }, applyOpenChange: false })
      h.form().requestSubmit()
      await h.settledWith('success')
      expect(h.openChange.mock.calls).toEqual([[false, { reason: 'success' }]])
    })
  }

  const unknown: Array<[string, () => unknown]> = [
    ['true', () => true],
    ['an empty object', () => ({})],
    ['an unknown status', () => ({ status: 'nope' })],
    ['a resolved fetch Response', async () => new Response(null, { status: 500 })],
  ]
  for (const [detail, answer] of unknown) {
    req('FCS-6-unknown-result', 'MUST', detail, async () => {
      const h = await ctx.open({ props: { onSubmit: answer as SubmitHandler } })
      h.type('name', 'Grace')
      h.form().requestSubmit()
      await h.settledWith('error')
      const result = h.state().submitResult as Extract<SubmitResult, { status: 'error' }>
      expect(result.errors.global?.length).toBeGreaterThanOrEqual(1)
      expect(h.state().isDirty).toBe(true)
      expect(h.openChange).not.toHaveBeenCalled()
      await h.expectStillOpen()
    })
  }

  req('FCS-6-error-without-errors', 'MUST', async () => {
    const h = await ctx.open({ props: { onSubmit: (() => ({ status: 'error' })) as unknown as SubmitHandler } })
    h.form().requestSubmit()
    await h.settledWith('error')
    expect((h.state().submitResult as Extract<SubmitResult, { status: 'error' }>).errors).toEqual({})
  })

  req('FCS-4-default-close-on-success', 'MUST', async () => {
    const h = await ctx.open({ props: { onSubmit: () => ({ status: 'success' }) } })
    h.form().requestSubmit()
    await h.closed()
    expect(h.reasons()).toEqual(['success'])
  })

  req('FCS-8-success-unguarded', 'MUST', async () => {
    const h = await ctx.open({
      props: { preventCloseWhenDirty: true, onCloseStart: () => false, onSubmit: async () => ({ status: 'success' }) },
    })
    h.type('name', 'Grace')
    h.form().requestSubmit()
    await h.closed()
    expect(h.reasons()).toEqual(['success'])
    expect(h.closeStart).not.toHaveBeenCalled()
  })

  req('FCS-6-success', 'MUST', 'closeOnSuccess=false', async () => {
    const h = await ctx.open({ props: { closeOnSuccess: false, onSubmit: async () => ({ status: 'success' }) } })
    h.type('name', 'Grace')
    h.form().requestSubmit()
    await h.settledWith('success')
    expect(h.state().isDirty).toBe(false)
    expect(h.openChange).not.toHaveBeenCalled()
    await h.expectStillOpen()
  })

  req('FCS-6-success', 'MUST', 'closeOnSuccess=true', async () => {
    const h = await ctx.open({ props: { onSubmit: async () => ({ status: 'success' }) }, applyOpenChange: false })
    h.type('name', 'Grace')
    h.form().requestSubmit()
    await h.settledWith('success')
    expect(h.state().isDirty).toBe(false)
    expect(h.reasons()).toEqual(['success'])
  })

  for (const [id, result] of [
    ['FCS-6-error-stays-open', failure],
    ['FCS-6-blocked-stays-open', { status: 'blocked', reason: 'Not allowed' }],
  ] as const) {
    const run = async (): Promise<void> => {
      const h = await ctx.open({ props: { onSubmit: async () => result } })
      h.type('name', 'Grace')
      h.form().requestSubmit()
      await h.settledWith(result.status)
      expect(h.state().isDirty).toBe(true)
      expect(h.openChange).not.toHaveBeenCalled()
      await h.expectStillOpen()
    }
    if (id === 'FCS-6-error-stays-open') req('FCS-6-error-stays-open', 'MUST', run)
    else req('FCS-6-blocked-stays-open', 'MUST', run)
  }

  const raw = 'RawFailure-7f3a'
  const throwing: Array<[string, SubmitHandler]> = [
    ['throws', () => {
      throw new Error(raw)
    }],
    ['rejects', () => Promise.reject(new Error(raw))],
  ]
  for (const [detail, onSubmit] of throwing) {
    req('FCS-6-exceptions', 'MUST', detail, async () => {
      const h = await ctx.open({ props: { onSubmit } })
      h.form().requestSubmit()
      await h.settledWith('error')
      const result = h.state().submitResult as Extract<SubmitResult, { status: 'error' }>
      expect(result.errors.global?.length).toBeGreaterThanOrEqual(1)
      expect(h.openChange).not.toHaveBeenCalled()
    })

    req('FCS-6-no-raw-exception', 'SHOULD', detail, async () => {
      const h = await ctx.open({ props: { onSubmit } })
      h.form().requestSubmit()
      await h.settledWith('error')
      expect(JSON.stringify(h.state().submitResult)).not.toContain(raw)
      expect(h.scope().textContent).not.toContain(raw)
    })
  }

  req('FCS-6-expose-result', 'MUST', async () => {
    const result: SubmitResult = { status: 'error', errors: { fields: { name: 'Taken' } } }
    const h = await ctx.open({ props: { onSubmit: async () => result } })
    h.form().requestSubmit()
    await h.settledWith('error')
    expect(h.state().submitResult).toEqual(result)
    await vi.waitFor(() => expect(h.slot().submitResult).toEqual(result), wait)
  })

  req('FCS-7-expose-to-consumer', 'MUST', async () => {
    const { onSubmit, submissions } = pendingSubmits()
    const h = await ctx.open({ props: { onSubmit, closeOnSuccess: false } })
    expect(h.state()).toEqual({ isDirty: false, isSubmitting: false, submitResult: null })
    h.type('name', 'Grace')
    expect(h.state().isDirty).toBe(true)
    await submitting(h)
    expect(h.state().isSubmitting).toBe(true)
    submissions[0]!.resolve({ status: 'success', data: 7 })
    await h.settledWith('success')
    expect(h.state()).toEqual({ isDirty: false, isSubmitting: false, submitResult: { status: 'success', data: 7 } })
  })

  req('FCS-7-submit-result-null', 'MUST', async () => {
    const { onSubmit, submissions } = pendingSubmits()
    const h = await ctx.open({ props: { onSubmit } })
    expect(h.state().submitResult).toBeNull()
    await submitting(h)
    submissions[0]!.resolve(failure)
    await h.settledWith('error')
    await submitting(h)
    expect(h.state().submitResult, 'while submitting').toBeNull()
    submissions[1]!.resolve(failure)
    await h.settledWith('error')
    await h.update({ open: false })
    await h.closed()
    await h.update({ open: true })
    await h.opened()
    expect(h.state().submitResult, 'after reopening').toBeNull()
  })

  // ── Default notifications ──────────────────────────────────────────
  async function messagesFor(result: SubmitResult, render: SlotRenderer = defaultContent) {
    const h = await ctx.open({ props: { onSubmit: async () => result }, slots: { content: render } })
    h.form().requestSubmit()
    await h.settledWith(result.status)
    return h
  }

  const shows = async (h: Harness, ...messages: string[]): Promise<void> => {
    await vi.waitFor(() => {
      for (const message of messages) expect(h.status()!.textContent).toContain(message)
    }, wait)
  }

  req('FCS-6-default-global-messages', 'MUST', async () => {
    const h = await messagesFor({ status: 'error', errors: { global: ['Server is down', 'Try later today'] } })
    await shows(h, 'Server is down', 'Try later today')
  })

  req('FCS-6-default-global-messages', 'MUST', 'an error without messages', async () => {
    const h = await messagesFor({ status: 'error', errors: {} })
    await vi.waitFor(() => expect(h.status()!.textContent?.trim(), 'a generic failure message').not.toBe(''), wait)
  })

  /** Whether some element holding `message` also holds `label`, without holding `other`. */
  function identified(root: Element, message: string, label: string, other: string): boolean {
    const holders = [root, ...root.querySelectorAll('*')].filter((e) => e.textContent?.includes(message))
    for (let node: Element | null = holders.at(-1) ?? null; node && root.contains(node); node = node.parentElement) {
      if (node.textContent?.includes(other)) return false
      if (node.textContent?.includes(label)) return true
    }
    return false
  }

  req('FCS-6-default-field-messages', 'MUST', 'by label, or by name without one', async () => {
    const h = await messagesFor(
      { status: 'error', errors: { fields: { first: 'Alpha problem', nickname: 'Beta problem' } } },
      content(field('Given name', 'first'), el('input', { name: 'nickname' })),
    )
    await shows(h, 'Alpha problem', 'Beta problem')
    expect(identified(h.status()!, 'Alpha problem', 'Given name', 'Beta problem'), 'by label').toBe(true)
    expect(identified(h.status()!, 'Beta problem', 'nickname', 'Alpha problem'), 'by name').toBe(true)
  })

  req('FCS-6-default-blocked-reason', 'MUST', async () => {
    const h = await messagesFor({ status: 'blocked', reason: 'Your plan does not allow this' })
    await shows(h, 'Your plan does not allow this')
  })

  const retryable: SubmitResult = { status: 'error', errors: { global: ['Offline'] }, retryable: true }

  req('FCS-6-no-auto-retry', 'MUST', async () => {
    const h = await messagesFor(retryable)
    await sleep(500)
    expect(h.submit).toHaveBeenCalledTimes(1)
  })

  req('FCS-6-retry-affordance', 'MUST', async (test) => {
    const label = capabilities.retryLabel
    if (!label) test.skip('the implementation presents no retry affordance')
    const { onSubmit, submissions } = pendingSubmits()
    const h = await ctx.open({ slots: { content: namedSubmit }, props: { onSubmit } })
    const submitter = h.fixture('named-submit')
    await userEvent.click(submitter)
    await submitted(h)
    submissions[0]!.resolve(retryable)
    await h.settledWith('error')
    h.type('name', 'Grace')
    await vi.waitFor(() => expect(h.buttons(label!)).toHaveLength(1), wait)
    await userEvent.click(h.button(label!))
    await vi.waitFor(() => expect(h.submit).toHaveBeenCalledTimes(2), wait)
    const [data, details] = h.submit.mock.calls[1]!
    expect(data.name, 'the current values').toBe('Grace')
    expect(details.submitter, 'the same submitter').toBe(submitter)
    expect(h.state().isSubmitting).toBe(true)
    await h.flush()
    await settle()
    for (const button of h.buttons(label!)) await userEvent.click(button, { force: true })
    h.slot().retry()
    await sleep(50)
    expect(h.submit, 'no second submission while submitting').toHaveBeenCalledTimes(2)
  })

  const notRetryable: Array<[string, SubmitResult]> = [
    ['without retryable', failure],
    ['retryable false', { status: 'error', errors: { global: ['It failed'] }, retryable: false }],
  ]
  for (const [detail, result] of notRetryable) {
    req('FCS-6-retry-only-retryable', 'MUST', detail, async (test) => {
      const label = capabilities.retryLabel
      if (!label) test.skip('the implementation presents no retry affordance')
      const h = await messagesFor(result)
      await shows(h, 'It failed')
      expect(h.buttons(label!)).toHaveLength(0)
    })
  }

  // ── The retry action (§7) ──────────────────────────────────────────
  async function failed(result: SubmitResult, options: Parameters<typeof ctx.open>[0] = {}) {
    const { onSubmit, submissions } = pendingSubmits()
    const h = await ctx.open({ ...options, props: { onSubmit, closeOnSuccess: false, ...options.props } })
    h.form().requestSubmit()
    await submitted(h)
    submissions[0]!.resolve(result)
    await h.settledWith(result.status)
    return { h, submissions }
  }

  for (const [detail, retry] of [
    ['from the consumer', (h: Harness) => h.actions.retry()],
    ['from a slot', (h: Harness) => h.slot().retry()],
  ] as const) {
    req('FCS-7-retry-action', 'MUST', detail, async () => {
      const { h, submissions } = await failed(retryable)
      h.type('name', 'Grace')
      retry(h)
      await vi.waitFor(() => expect(h.submit).toHaveBeenCalledTimes(2), wait)
      expect(h.submit.mock.calls[1]![0].name).toBe('Grace')
      expect(h.submit.mock.calls[1]![1].submitter).toBeNull()
      expect(h.state().isSubmitting).toBe(true)
      expect(h.state().submitResult).toBeNull()
      submissions[1]!.resolve({ status: 'success' })
      await h.settledWith('success')
      expect(h.nativeSubmits).toEqual([{ defaultPrevented: true }, { defaultPrevented: true }])
    })
  }

  const ignored: Array<[string, SubmitResult]> = [
    ['after an error without retryable', failure],
    ['after a blocked result', { status: 'blocked', reason: 'Not allowed' }],
    ['after a success', { status: 'success' }],
  ]
  for (const [detail, result] of ignored) {
    req('FCS-7-retry-action', 'MUST', `no effect ${detail}`, async () => {
      const { h } = await failed(result)
      h.actions.retry()
      h.slot().retry()
      await sleep(50)
      expect(h.submit).toHaveBeenCalledTimes(1)
    })
  }

  req('FCS-7-retry-action', 'MUST', 'no effect before any submission', async () => {
    const h = await ctx.open()
    h.actions.retry()
    await sleep(50)
    expect(h.submit).not.toHaveBeenCalled()
  })

  req('FCS-7-retry-action', 'MUST', 'no effect while submitting', async () => {
    const { h } = await failed(retryable)
    h.actions.retry()
    await vi.waitFor(() => expect(h.submit).toHaveBeenCalledTimes(2), wait)
    h.actions.retry()
    await sleep(50)
    expect(h.submit).toHaveBeenCalledTimes(2)
  })

  req('FCS-7-retry-action', 'MUST', 'no effect while confirming a close', async () => {
    const answer = deferred<boolean>()
    const { h } = await failed(retryable, { props: { onCloseStart: () => answer.promise } })
    h.actions.requestClose('cancel')
    await vi.waitFor(() => expect(h.closeStart).toHaveBeenCalled(), wait)
    await h.flush()
    h.actions.retry()
    await sleep(50)
    expect(h.submit).toHaveBeenCalledTimes(1)
  })

  req('FCS-7-retry-action', 'MUST', 'no effect once closed', async () => {
    const { h } = await failed(retryable)
    await h.update({ open: false })
    await h.closed()
    h.actions.retry()
    await sleep(50)
    expect(h.submit).toHaveBeenCalledTimes(1)
  })

  req('FCS-7-retry-action', 'MUST', 'constraint validation runs', async () => {
    const render = content(field('Name', 'name', { value: 'Ada', required: true }))
    const { h } = await failed(retryable, { slots: { content: render } })
    h.type('name', '')
    h.actions.retry()
    await sleep(50)
    expect(h.submit).toHaveBeenCalledTimes(1)
    expect(h.state().isSubmitting).toBe(false)
  })

  req('FCS-7-retry-action', 'MUST', 'without a submitter once it has been removed', async () => {
    let offered = true
    const render: SlotRenderer = () => [
      field('Name', 'name', { value: 'Ada' }),
      ...(offered ? [fixtureButton('named-submit', undefined, { type: 'submit', name: 'intent', value: 'publish' })] : []),
    ]
    const { onSubmit, submissions } = pendingSubmits()
    const h = await ctx.open({ slots: { content: render }, props: { onSubmit } })
    await userEvent.click(h.fixture('named-submit'))
    await submitted(h)
    submissions[0]!.resolve(retryable)
    await h.settledWith('error')
    offered = false
    await h.update({})
    expect(document.querySelector('[data-fcs-id="named-submit"]')).toBeNull()
    h.actions.retry()
    await vi.waitFor(() => expect(h.submit).toHaveBeenCalledTimes(2), wait)
    expect(h.submit.mock.calls[1]![1].submitter).toBeNull()
  })

  // ── Submitting state ───────────────────────────────────────────────
  const closeAttempts: Array<[string, (h: Harness) => Promise<void> | void]> = [
    ['Escape', () => userEvent.keyboard('{Escape}').then(() => {})],
    ['Escape twice', () => userEvent.keyboard('{Escape}{Escape}').then(() => {})],
    ['the cancel button', (h) => userEvent.click(h.cancelButton(), { force: true })],
    ['requestClose from the consumer', (h) => h.actions.requestClose('cancel')],
    ['requestClose from a slot', (h) => h.slot().requestClose('close-button')],
    ...(capabilities.outsideInteractionCloses
      ? [['outside interaction', (h: Harness) => h.clickOutside()] as [string, (h: Harness) => Promise<void>]]
      : []),
  ]

  for (const [name, attempt] of closeAttempts) {
    req('FCS-8-reject-close-busy', 'MUST', `${name} while submitting`, async () => {
      const { onSubmit } = pendingSubmits()
      const h = await ctx.open({ props: { onSubmit, onCloseStart: () => true } })
      await submitting(h)
      await attempt(h)
      await h.expectStillOpen()
      expect(h.openChange).not.toHaveBeenCalled()
      expect(h.closeStart).not.toHaveBeenCalled()
    })
  }

  const editable = content(
    field('Name', 'name', { value: 'Ada' }),
    el('input', { type: 'checkbox', name: 'agree', 'aria-label': 'Agree' }),
  )

  async function busy(position: 'center' | 'inline') {
    const { onSubmit, submissions } = pendingSubmits()
    const h = await ctx.open({ position, slots: { content: editable }, props: { onSubmit } })
    h.type('name', 'Grace')
    const before = entries(h.form())
    h.control('name').focus()
    await userEvent.keyboard('{Enter}')
    await vi.waitFor(() => expect(h.state().isSubmitting).toBe(true), wait)
    await h.flush()
    await settle()
    return { h, before, finish: () => submissions[0]!.resolve(failure) }
  }

  for (const position of ['center', 'inline'] as const) {
    req('FCS-8-edit-prevented', 'MUST', position, async () => {
      const { h } = await busy(position)
      h.control('name').focus()
      await userEvent.keyboard('x')
      await userEvent.click(h.control('agree'), { force: true })
      expect(h.control('name').value).toBe('Grace')
      expect(h.control('agree').checked).toBe(false)
    })

    req('FCS-8-edit-lock-neutral', 'MUST', position, async () => {
      const { h, before } = await busy(position)
      expect(entries(h.form())).toEqual(before)
      expect(h.state().isDirty).toBe(true)
    })

    req('FCS-8-edit-restored', 'MUST', position, async () => {
      const { h, finish } = await busy(position)
      finish()
      await h.settledWith('error')
      const input = h.control('name')
      input.focus()
      input.setSelectionRange(input.value.length, input.value.length)
      await userEvent.keyboard('x')
      expect(input.value).toBe('Gracex')
      await userEvent.click(h.control('agree'))
      expect(h.control('agree').checked).toBe(true)
    })
  }

  for (const position of ['center', 'inline'] as const) {
    req('FCS-8.1-notifications-not-inert', 'SHOULD', position, async () => {
      const { h } = await busy(position)
      expect(h.status()!.closest('[inert]')).toBeNull()
    })
  }

  req('FCS-8-edit-focus-inside', 'MUST', 'submitting from a field', async () => {
    const { h } = await busy('center')
    expect(h.dialog()!.contains(document.activeElement)).toBe(true)
  })

  req('FCS-8-edit-focus-inside', 'MUST', 'submitting from the submit button', async () => {
    const { onSubmit } = pendingSubmits()
    const h = await ctx.open({ props: { onSubmit } })
    await userEvent.click(h.submitButton())
    await vi.waitFor(() => expect(h.state().isSubmitting).toBe(true), wait)
    await h.flush()
    await settle()
    expect(h.dialog()!.contains(document.activeElement)).toBe(true)
  })

  req('FCS-8-edit-focus-restore', 'SHOULD', async () => {
    const { h, finish } = await busy('center')
    finish()
    await h.settledWith('error')
    await vi.waitFor(() => expect(document.activeElement).toBe(h.control('name')), wait)
  })

  // ── Submission tracking ────────────────────────────────────────────
  async function reopenedWhilePending() {
    const { onSubmit, submissions } = pendingSubmits()
    const h = await ctx.open({ props: { onSubmit } })
    await submitting(h)
    await h.update({ open: false })
    await h.closed()
    await h.update({ open: true })
    await h.opened()
    return { h, submissions }
  }

  req('FCS-8-tracking-discarded', 'MUST', async () => {
    const { h, submissions } = await reopenedWhilePending()
    expect(h.state().isSubmitting).toBe(false)
    submissions[0]!.resolve({ status: 'success' })
    await sleep(100)
    expect(h.openChange).not.toHaveBeenCalled()
    expect(h.state().submitResult).toBeNull()
    await h.expectStillOpen()
  })

  req('FCS-8-tracking-current', 'MUST', async () => {
    const { h, submissions } = await reopenedWhilePending()
    await submitting(h)
    submissions[0]!.resolve(failure)
    await sleep(100)
    expect(h.state().isSubmitting).toBe(true)
    expect(h.state().submitResult).toBeNull()
    submissions[1]!.resolve({ status: 'blocked', reason: 'Second' })
    await h.settledWith('blocked')
  })

  req('FCS-8-tracking-late', 'MUST', async () => {
    const { onSubmit, submissions } = pendingSubmits()
    const h = await ctx.open({ props: { onSubmit } })
    await submitting(h)
    await h.update({ open: false })
    await h.closed()
    submissions[0]!.resolve({ status: 'success' })
    await vi.waitFor(() => expect(h.state().isSubmitting).toBe(false), wait)
    await sleep(100)
    expect(h.openChange).not.toHaveBeenCalled()
    expect(h.dirtyChange).not.toHaveBeenCalled()
    expect(h.closeComplete).toHaveBeenCalledTimes(1)
    expect(h.state().submitResult).toBeNull()
  })

  for (const detail of ['resolves', 'rejects'] as const) {
    req('FCS-8-tracking-no-throw', 'MUST', `${detail} after unmount`, async () => {
      const errors = ctx.watchErrors()
      const { onSubmit, submissions } = pendingSubmits()
      const h = await ctx.open({ props: { onSubmit } })
      await submitting(h)
      await h.unmount()
      if (detail === 'resolves') submissions[0]!.resolve({ status: 'success' })
      else submissions[0]!.reject(new Error('late failure'))
      await sleep(100)
      expect(errors).toEqual([])
      expect(h.openChange).not.toHaveBeenCalled()
    })
  }
}
