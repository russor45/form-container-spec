/** Dirty inactivity (§4, §8). Real timers throughout. */
import type { SpecProps, SubmitResult } from '../adapter.js'
import type { Context, Harness, HarnessOptions } from '../context.js'
import { deferred, settle, sleep } from '../dom.js'
import { content, field, fixtureButton } from '../fixtures.js'

const INACTIVITY = 100

export function inactivity(ctx: Context): void {
  const { req, expect, vi, userEvent, watchErrors, wait } = ctx

  const open = (props: Partial<SpecProps> = {}, options: Omit<HarnessOptions, 'props'> = {}) =>
    ctx.open({
      ...options,
      props: { closeOnSuccess: false, dirtyInactivityMs: INACTIVITY, onDirtyInactivity: () => {}, ...props },
    })

  const fire = (element: Element, type: 'input' | 'change'): void =>
    void element.dispatchEvent(new Event(type, { bubbles: true }))

  const called = (h: Harness, times = 1) =>
    vi.waitFor(() => expect(h.inactivity).toHaveBeenCalledTimes(times), wait)

  /** Waits for call number `index`, which must come at least `duration` after `since`. */
  async function calledAfter(h: Harness, since: number, duration = INACTIVITY, index = 0): Promise<void> {
    await called(h, index + 1)
    // One millisecond of allowance for timer rounding.
    expect(h.inactivityLog[index]!.at - since).toBeGreaterThanOrEqual(duration - 1)
  }

  /** Waits for well over the duration, during which no call may come. */
  async function quiet(h: Harness, ms = INACTIVITY * 3): Promise<void> {
    await sleep(ms)
    expect(h.inactivity).not.toHaveBeenCalled()
  }

  // ── Enabling ───────────────────────────────────────────────────────
  req('FCS-4-default-dirty-inactivity', 'MUST', async () => {
    const h = await open({ dirtyInactivityMs: undefined })
    h.type('name', 'Grace')
    await quiet(h, 400)
  })

  for (const ms of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
    req('FCS-8-inactivity-disabled', 'MUST', `dirtyInactivityMs of ${ms}`, async () => {
      const h = await open({ dirtyInactivityMs: ms })
      h.type('name', 'Grace')
      await quiet(h)
    })
  }

  req('FCS-8-inactivity-disabled', 'MUST', 'disabled while the timer runs', async () => {
    const h = await open({ dirtyInactivityMs: 300 })
    h.type('name', 'Grace')
    await h.update({ dirtyInactivityMs: undefined })
    await h.update({ dirtyInactivityMs: 300 })
    await quiet(h, 600)
  })

  // ── Starting and restarting ────────────────────────────────────────
  for (const type of ['input', 'change'] as const) {
    req('FCS-8-inactivity-start', 'MUST', `a ${type} event that makes the form dirty`, async () => {
      const h = await open()
      const changed = performance.now()
      h.control('name').value = 'Grace'
      fire(h.control('name'), type)
      await calledAfter(h, changed)
    })
  }

  req('FCS-8-inactivity-start', 'MUST', 'a further edit restarts the timer', async () => {
    const h = await open()
    h.type('name', 'Grace')
    await sleep(60)
    const changed = performance.now()
    h.type('name', 'Linus')
    await calledAfter(h, changed)
  })

  req('FCS-8-inactivity-start', 'MUST', 'a cancelled reset restarts the timer', async () => {
    const resettable = content(
      field('Name', 'name', { value: 'Ada' }),
      fixtureButton('reset', undefined, { type: 'reset' }),
    )
    const h = await open({ dirtyInactivityMs: 300 }, { slots: { content: resettable } })
    h.form().addEventListener('reset', (event) => event.preventDefault())
    h.type('name', 'Grace')
    await sleep(150)
    const reset = performance.now()
    await userEvent.click(h.fixture('reset'))
    await calledAfter(h, reset, 300)
  })

  req('FCS-8-inactivity-start', 'MUST', 'an edit while clean starts nothing', async () => {
    const h = await open()
    fire(h.control('name'), 'input')
    await quiet(h)
  })

  // ── Returning to idle ──────────────────────────────────────────────
  req('FCS-8-inactivity-reenter', 'MUST', 'after an error result', async () => {
    const submission = deferred<SubmitResult>()
    const h = await open({ onSubmit: () => submission.promise })
    h.type('name', 'Grace')
    h.form().requestSubmit()
    await sleep(INACTIVITY * 2)
    const settled = performance.now()
    submission.resolve({ status: 'error', errors: { global: ['No'] } })
    await calledAfter(h, settled)
  })

  for (const allow of [false, true]) {
    req('FCS-8-inactivity-reenter', 'MUST', `onCloseStart answers ${allow} and it stays open`, async () => {
      const answer = deferred<boolean>()
      const h = await open({ onCloseStart: () => answer.promise }, { applyOpenChange: false })
      h.type('name', 'Grace')
      h.actions.requestClose('cancel')
      await vi.waitFor(() => expect(h.closeStart).toHaveBeenCalled(), wait)
      await sleep(INACTIVITY * 2)
      const answered = performance.now()
      answer.resolve(allow)
      await calledAfter(h, answered)
      expect(h.openChange).toHaveBeenCalledTimes(allow ? 1 : 0)
    })
  }

  // ── Stopping ───────────────────────────────────────────────────────
  req('FCS-8-inactivity-stop', 'MUST', 'reverting to clean', async () => {
    const h = await open()
    h.type('name', 'Grace')
    h.type('name', 'Ada')
    await quiet(h)
  })

  req('FCS-8-inactivity-stop', 'MUST', 'resetDirtyBaseline', async () => {
    const h = await open()
    h.type('name', 'Grace')
    h.actions.resetDirtyBaseline()
    await quiet(h)
  })

  req('FCS-8-inactivity-stop', 'MUST', 'a success that leaves the container open', async () => {
    const h = await open({ onSubmit: () => ({ status: 'success' }) })
    h.type('name', 'Grace')
    h.form().requestSubmit()
    await h.settledWith('success')
    await quiet(h)
  })

  req('FCS-8-inactivity-stop', 'MUST', 'a pending submission', async () => {
    const submission = deferred<SubmitResult>()
    const h = await open({ onSubmit: () => submission.promise })
    h.type('name', 'Grace')
    h.form().requestSubmit()
    await quiet(h)
    submission.resolve({ status: 'success' })
    await h.settledWith('success')
    await quiet(h)
  })

  req('FCS-8-inactivity-stop', 'MUST', 'confirming a close, even after an edit', async () => {
    const answer = deferred<boolean>()
    const h = await open({ onCloseStart: () => answer.promise })
    h.type('name', 'Grace')
    h.actions.requestClose('cancel')
    await vi.waitFor(() => expect(h.closeStart).toHaveBeenCalled(), wait)
    h.type('name', 'Linus')
    await quiet(h)
  })

  req('FCS-8-inactivity-stop', 'MUST', 'closing', async () => {
    const h = await open()
    h.type('name', 'Grace')
    await h.update({ open: false })
    await quiet(h)
  })

  req('FCS-8-inactivity-stop', 'MUST', 'unmounting', async () => {
    const errors = watchErrors()
    const h = await open()
    h.type('name', 'Grace')
    await h.unmount()
    await quiet(h)
    expect(errors).toEqual([])
  })

  // ── Firing ─────────────────────────────────────────────────────────
  req('FCS-8-inactivity-once', 'MUST', async () => {
    const h = await open()
    h.type('name', 'Grace')
    await called(h)
    await sleep(INACTIVITY * 3)
    expect(h.inactivity).toHaveBeenCalledTimes(1)
    expect(h.inactivityLog[0]!.args).toEqual([])
    h.type('name', 'Linus')
    await called(h, 2)
  })

  req('FCS-8-inactivity-not-early', 'MUST', async () => {
    const h = await open({ dirtyInactivityMs: 300 })
    const changed = performance.now()
    h.type('name', 'Grace')
    await quiet(h, 200)
    await calledAfter(h, changed, 300)
  })

  // `setTimeout` runs a longer delay than 2^31 - 1 milliseconds at once.
  req('FCS-8-inactivity-not-early', 'MUST', 'a duration longer than one browser timeout holds', async () => {
    const h = await open({ dirtyInactivityMs: 2 ** 31 })
    h.type('name', 'Grace')
    await quiet(h)
  })

  req('FCS-8-inactivity-duration-change', 'MUST', 'a longer duration', async () => {
    const h = await open()
    const first = performance.now()
    h.type('name', 'Grace')
    await h.update({ dirtyInactivityMs: 400 })
    await calledAfter(h, first)
    expect(h.inactivityLog[0]!.at - first, 'the running timer keeps its duration').toBeLessThan(300)
    const second = performance.now()
    h.type('name', 'Linus')
    await calledAfter(h, second, 400, 1)
  })

  req('FCS-8-inactivity-duration-change', 'MUST', 'a shorter duration', async () => {
    const h = await open({ dirtyInactivityMs: 400 })
    const changed = performance.now()
    h.type('name', 'Grace')
    await h.update({ dirtyInactivityMs: INACTIVITY })
    await calledAfter(h, changed, 400)
  })

  req('FCS-8-inactivity-no-effect', 'MUST', async () => {
    const h = await open()
    h.type('name', 'Grace')
    await h.flush()
    const before = h.state()
    expect(h.inactivity, 'read before the call').not.toHaveBeenCalled()
    await called(h)
    await h.flush()
    await settle()
    expect(h.state()).toEqual(before)
    expect(h.control('name').value).toBe('Grace')
    expect(h.openChange).not.toHaveBeenCalled()
    expect(h.shown()).toBe(true)
  })
}
