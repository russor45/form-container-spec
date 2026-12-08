/** Custom form values: getValues, valuesEqual and notifyValueChange (§6, §7, §8). Optional feature. */
import type { SpecProps, SubmitResult } from '../adapter.js'
import type { Context, Harness, HarnessOptions, TestControls } from '../context.js'
import { deferred, settle, sleep } from '../dom.js'
import { content, field } from '../fixtures.js'
import { el } from '../nodes.js'

const DEBOUNCE = 50
const INACTIVITY = 100

/** Values held outside the form, as component state would hold them. */
function store(initial: Record<string, unknown>) {
  let current = initial
  return {
    getValues: (): Record<string, unknown> => current,
    get current() {
      return current
    },
    set(next: Record<string, unknown>): void {
      current = next
    },
  }
}

export function values(ctx: Context): void {
  const { req, expect, vi, userEvent, wait } = ctx
  const supported = ctx.adapter.capabilities.customFormValues === true

  /** Skips the test unless the implementation supports custom form values (§6, MAY). */
  const requireSupport = (test: TestControls): void => {
    if (!supported) test.skip('the implementation does not support custom form values (§6, MAY)')
  }

  /** A content slot with no named control, so the form itself contributes no values. */
  const unnamed = content(el('p', {}, 'Tags are held outside the form'))

  const open = (props: Partial<SpecProps>, options: Omit<HarnessOptions, 'props'> = {}) =>
    ctx.open({ slots: { content: unnamed }, ...options, props: { debounceMs: DEBOUNCE, closeOnSuccess: false, ...props } })

  /** Reports a change made through code. */
  const notify = (h: Harness): void => h.actions.notifyValueChange!()

  // ── §6 / §7: the three parts ──────────────────────────────────────────
  req('FCS-6-values-all-parts', 'MUST', async (test) => {
    requireSupport(test)
    const h = await open({})
    expect(typeof h.actions.notifyValueChange, 'notifyValueChange on the consumer side').toBe('function')
    const tags = store({ tags: ['a'] })
    const accepted = await open({ getValues: tags.getValues, valuesEqual: () => true })
    expect(accepted.state().isDirty).toBe(false)
  })

  req('FCS-7-notify-action', 'MUST', 'consumer and slots', async (test) => {
    requireSupport(test)
    const h = await open({})
    expect(typeof h.actions.notifyValueChange).toBe('function')
    expect(typeof h.slot('content').notifyValueChange).toBe('function')
  })

  // ── §6: submit data ───────────────────────────────────────────────────
  req('FCS-6-values-data', 'MUST', 'no named controls', async (test) => {
    requireSupport(test)
    const tags = store({ title: 'Launch', tags: ['a', 'b'], due: null })
    const h = await open({ getValues: tags.getValues })
    tags.set({ title: 'Launch', tags: ['a', 'b', 'c'], due: null })
    notify(h)
    h.form().requestSubmit()
    await vi.waitFor(() => expect(h.submit).toHaveBeenCalledTimes(1), wait)
    expect(h.submit.mock.calls[0]![0]).toEqual({ title: 'Launch', tags: ['a', 'b', 'c'], due: null })
  })

  req('FCS-6-values-data', 'MUST', 'named controls do not contribute', async (test) => {
    requireSupport(test)
    const h = await ctx.open({
      slots: { content: content(field('Name', 'name', { value: 'Ada' })) },
      props: { getValues: () => ({ supplied: true }), closeOnSuccess: false },
    })
    h.form().requestSubmit()
    await vi.waitFor(() => expect(h.submit).toHaveBeenCalledTimes(1), wait)
    expect(h.submit.mock.calls[0]![0]).toEqual({ supplied: true })
  })

  req('FCS-6-values-throw-submit', 'MUST', async (test) => {
    requireSupport(test)
    let fail = false
    const h = await open({
      getValues: () => {
        if (fail) throw new Error('values unavailable')
        return { name: 'Ada' }
      },
    })
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
    ctx.cleanup(() => errors.mockRestore())
    fail = true
    h.form().requestSubmit()
    await h.settledWith('error')
    expect(h.submit).not.toHaveBeenCalled()
    expect(h.state().submitResult).toMatchObject({ status: 'error' })
  })

  // ── §8: notifyValueChange is an observable value change ───────────────
  req('FCS-8-notify-observable', 'MUST', 'dirty, then clean again', async (test) => {
    requireSupport(test)
    const tags = store({ tags: ['a'] })
    const h = await open({ getValues: tags.getValues })
    expect(h.state().isDirty).toBe(false)
    tags.set({ tags: ['a', 'b'] })
    notify(h)
    expect(h.state().isDirty).toBe(true)
    tags.set({ tags: ['a'] })
    notify(h)
    expect(h.state().isDirty).toBe(false)
  })

  req('FCS-8-notify-observable', 'MUST', 'onDirtyChange follows', async (test) => {
    requireSupport(test)
    const tags = store({ tags: [] })
    const h = await open({ getValues: tags.getValues })
    tags.set({ tags: ['x'] })
    notify(h)
    await vi.waitFor(() => expect(h.dirtyLog.map((entry) => entry.value)).toEqual([true]), wait)
  })

  req('FCS-8-notify-observable', 'MUST', 'in FormData mode', async (test) => {
    requireSupport(test)
    const h = await ctx.open({ props: { debounceMs: DEBOUNCE } })
    h.control('name').value = 'Grace'
    notify(h)
    expect(h.state().isDirty).toBe(true)
  })

  // ── §6: the baseline is a copy ────────────────────────────────────────
  req('FCS-6-values-baseline-copy', 'MUST', 'mutating the returned object', async (test) => {
    requireSupport(test)
    const shared = { tags: ['a'], meta: { owner: 'Ada' } }
    const h = await open({ getValues: () => shared })
    shared.tags.push('b')
    notify(h)
    expect(h.state().isDirty, 'a nested array changed').toBe(true)
    shared.tags.pop()
    notify(h)
    expect(h.state().isDirty).toBe(false)
    shared.meta.owner = 'Grace'
    notify(h)
    expect(h.state().isDirty, 'a nested object changed').toBe(true)
  })

  // ── §8: the default comparison of supplied values ─────────────────────
  req('FCS-8-equal-default', 'MUST', 'fresh objects with equal contents', async (test) => {
    requireSupport(test)
    const make = (time: number) => ({
      when: new Date(time),
      nested: { list: [1, 'two', { three: 3 }], flag: true },
      count: Number.NaN,
      none: null,
    })
    let time = 0
    const h = await open({ getValues: () => make(time) })
    notify(h)
    expect(h.state().isDirty, 'equal contents in new objects').toBe(false)
    time = 1
    notify(h)
    expect(h.state().isDirty, 'a date with another time').toBe(true)
  })

  req('FCS-8-equal-default', 'MUST', 'arrays by order, kinds distinct', async (test) => {
    requireSupport(test)
    const tags = store({ tags: ['a', 'b'] })
    const h = await open({ getValues: tags.getValues })
    tags.set({ tags: ['b', 'a'] })
    notify(h)
    expect(h.state().isDirty, 'order matters').toBe(true)
    tags.set({ tags: { 0: 'a', 1: 'b' } })
    notify(h)
    expect(h.state().isDirty, 'an array differs from a plain object').toBe(true)
    tags.set({ tags: ['a', 'b'], extra: 'x' })
    notify(h)
    expect(h.state().isDirty, 'an added key').toBe(true)
  })

  req('FCS-8-equal-default', 'MUST', 'files by their metadata', async (test) => {
    requireSupport(test)
    const file = (name: string) => new File(['content'], name, { type: 'text/plain', lastModified: 1000 })
    const files = store({ doc: file('a.txt') })
    const h = await open({ getValues: files.getValues })
    files.set({ doc: file('a.txt') })
    notify(h)
    expect(h.state().isDirty, 'another File with the same metadata').toBe(false)
    files.set({ doc: file('b.txt') })
    notify(h)
    expect(h.state().isDirty).toBe(true)
  })

  req('FCS-8-equal-undefined-key', 'SHOULD', async (test) => {
    requireSupport(test)
    const form = store({ name: 'Ada' })
    const h = await open({ getValues: form.getValues })
    form.set({ name: 'Ada', nickname: undefined })
    notify(h)
    expect(h.state().isDirty).toBe(false)
  })

  // ── §8: valuesEqual ───────────────────────────────────────────────────
  const trimmedEqual = (a: Record<string, unknown>, b: Record<string, unknown>): boolean =>
    String(a.name ?? '').trim() === String(b.name ?? '').trim()

  req('FCS-8-equal-override', 'MUST', 'with getValues', async (test) => {
    requireSupport(test)
    const form = store({ name: 'Ada' })
    const valuesEqual = vi.fn(trimmedEqual)
    const h = await open({ getValues: form.getValues, valuesEqual })
    form.set({ name: '  Ada ' })
    notify(h)
    expect(h.state().isDirty, 'valuesEqual says equal').toBe(false)
    expect(valuesEqual).toHaveBeenLastCalledWith({ name: 'Ada' }, { name: '  Ada ' })
    form.set({ name: 'Grace' })
    notify(h)
    expect(h.state().isDirty).toBe(true)
  })

  req('FCS-8-equal-override', 'MUST', 'in FormData mode', async (test) => {
    requireSupport(test)
    const valuesEqual = vi.fn(trimmedEqual)
    const h = await ctx.open({ props: { debounceMs: DEBOUNCE, valuesEqual } })
    h.type('name', ' Ada ')
    expect(h.state().isDirty, 'valuesEqual says equal').toBe(false)
    expect(valuesEqual).toHaveBeenLastCalledWith({ name: 'Ada', email: '' }, { name: ' Ada ', email: '' })
    h.type('name', 'Grace')
    expect(h.state().isDirty).toBe(true)
  })

  req('FCS-8-equal-override', 'MUST', 'used for every comparison', async (test) => {
    requireSupport(test)
    const form = store({ name: 'Ada' })
    const h = await open({ getValues: form.getValues, valuesEqual: () => true })
    form.set({ name: 'Grace', tags: [1] })
    notify(h)
    expect(h.state().isDirty).toBe(false)
  })

  req('FCS-8-equal-throw', 'MUST', async (test) => {
    requireSupport(test)
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
    ctx.cleanup(() => errors.mockRestore())
    const form = store({ name: 'Ada' })
    const h = await open({
      getValues: form.getValues,
      valuesEqual: () => {
        throw new Error('cannot compare')
      },
    })
    notify(h)
    expect(h.state().isDirty, 'not equal, so unsaved work stays protected').toBe(true)
  })

  req('FCS-6-values-throw-dirty', 'MUST', async (test) => {
    requireSupport(test)
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
    ctx.cleanup(() => errors.mockRestore())
    let fail = false
    const form = store({ name: 'Ada' })
    const h = await open({
      getValues: () => {
        if (fail) throw new Error('values unavailable')
        return form.current
      },
    })
    form.set({ name: 'Grace' })
    notify(h)
    expect(h.state().isDirty).toBe(true)
    fail = true
    notify(h)
    expect(h.state().isDirty, 'dirty stays dirty').toBe(true)
    // A capture that throws leaves the baseline, and so isDirty, as they were.
    h.actions.resetDirtyBaseline()
    await h.flush()
    await settle()
    expect(h.state().isDirty, 'a failed recapture keeps it dirty').toBe(true)
    fail = false
    form.set({ name: 'Ada' })
    notify(h)
    fail = true
    notify(h)
    expect(h.state().isDirty, 'clean stays clean').toBe(false)
  })

  // ── §6: the rest of dirty tracking uses the supplied values ───────────
  req('FCS-6-values-dirty', 'MUST', 'preventCloseWhenDirty', async (test) => {
    requireSupport(test)
    const tags = store({ tags: [] })
    const h = await open({ getValues: tags.getValues, preventCloseWhenDirty: true })
    tags.set({ tags: ['x'] })
    notify(h)
    h.actions.requestClose('cancel')
    await userEvent.keyboard('{Escape}')
    await h.expectStillOpen()
    expect(h.openChange).not.toHaveBeenCalled()
  })

  req('FCS-6-values-dirty', 'MUST', 'recapture after success', async (test) => {
    requireSupport(test)
    const tags = store({ tags: [] })
    const h = await open({ getValues: tags.getValues, onSubmit: async () => ({ status: 'success' }) as SubmitResult })
    tags.set({ tags: ['x'] })
    notify(h)
    h.form().requestSubmit()
    await h.settledWith('success')
    expect(h.state().isDirty).toBe(false)
    notify(h)
    expect(h.state().isDirty, 'the new baseline holds the saved values').toBe(false)
    tags.set({ tags: [] })
    notify(h)
    expect(h.state().isDirty, 'the old values now differ').toBe(true)
  })

  req('FCS-6-values-dirty', 'MUST', 'resetDirtyBaseline', async (test) => {
    requireSupport(test)
    const tags = store({ tags: [] })
    const h = await open({ getValues: tags.getValues })
    tags.set({ tags: ['loaded'] })
    notify(h)
    h.actions.resetDirtyBaseline()
    await h.flush()
    await settle()
    expect(h.state().isDirty).toBe(false)
    tags.set({ tags: [] })
    notify(h)
    expect(h.state().isDirty).toBe(true)
  })

  req('FCS-6-values-dirty', 'MUST', 'notifyValueChange restarts the inactivity timer', async (test) => {
    requireSupport(test)
    const tags = store({ tags: [] })
    const h = await open({ getValues: tags.getValues, dirtyInactivityMs: INACTIVITY, onDirtyInactivity: () => {} })
    tags.set({ tags: ['x'] })
    notify(h)
    await sleep(INACTIVITY / 2)
    tags.set({ tags: ['x', 'y'] })
    const changed = performance.now()
    notify(h)
    await vi.waitFor(() => expect(h.inactivity).toHaveBeenCalledTimes(1), wait)
    // One millisecond of allowance for timer rounding.
    expect(h.inactivityLog[0]!.at - changed).toBeGreaterThanOrEqual(INACTIVITY - 1)
  })

  req('FCS-6-values-dirty', 'MUST', 'a pending submission keeps the supplied baseline', async (test) => {
    requireSupport(test)
    const submission = deferred<SubmitResult>()
    const tags = store({ tags: [] })
    const h = await open({ getValues: tags.getValues, onSubmit: () => submission.promise })
    tags.set({ tags: ['x'] })
    notify(h)
    h.form().requestSubmit()
    await h.flush()
    submission.resolve({ status: 'error', errors: { global: ['No'] } })
    await h.settledWith('error')
    expect(h.state().isDirty).toBe(true)
  })
}
