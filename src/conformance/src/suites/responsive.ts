/** Responsive positioning (§5, §10.1). */
import type { Position, SpecProps, SubmitResult } from '../adapter.js'
import type { Context, Harness } from '../context.js'
import { anchored, deferred, settle, sleep, stableRect, type Anchor } from '../dom.js'

const HEIGHT = 800
const DESKTOP = 1280

export function responsive(ctx: Context): void {
  const { req, expect, vi, page, adapter, wait } = ctx
  const breakpoint = adapter.capabilities.mobileBreakpoint ?? 768
  const mobile = Math.min(600, breakpoint - 1)

  async function resize(width: number): Promise<void> {
    await page.viewport(width, HEIGHT)
    await vi.waitFor(() => expect(window.innerWidth).toBe(width), wait)
    await settle()
  }

  const opposite: Partial<Record<Anchor, Anchor>> = { left: 'right', right: 'left', top: 'bottom', bottom: 'top' }

  /** An edge anchor must touch its edge and not the opposite one. */
  async function expectAnchor(h: Harness, anchor: Anchor): Promise<void> {
    await vi.waitFor(async () => {
      const dialog = h.dialog()
      expect(dialog, 'a dialog').not.toBeNull()
      const rect = await stableRect(dialog!)
      const other = opposite[anchor]
      expect(
        anchored(rect, anchor) && !(other && anchored(rect, other)),
        `anchored ${anchor} at width ${window.innerWidth}: ${JSON.stringify(rect)}`,
      ).toBe(true)
    }, wait)
  }

  const swapping: Partial<SpecProps> = { position: 'left', mobilePosition: 'right' }

  req('FCS-5-mobile-position', 'MUST', async () => {
    const h = await ctx.open({ position: 'left', props: swapping })
    await expectAnchor(h, 'left')
    await resize(mobile)
    await expectAnchor(h, 'right')
  })

  req('FCS-5-breakpoint-definition', 'MUST', async () => {
    await resize(breakpoint - 1)
    const h = await ctx.open({ position: 'left', props: swapping })
    await expectAnchor(h, 'right')
    await resize(breakpoint)
    await expectAnchor(h, 'left')
  })

  req('FCS-5-default-breakpoint', 'SHOULD', async () => {
    await resize(767)
    const h = await ctx.open({ position: 'left', props: swapping })
    await expectAnchor(h, 'right')
    await resize(768)
    await expectAnchor(h, 'left')
  })

  const mappings: Array<[Position, Anchor]> = [
    ['left', 'bottom'],
    ['right', 'bottom'],
    ['center', 'center'],
    ['top', 'bottom'],
    ['bottom', 'bottom'],
  ]
  for (const [position, expected] of mappings) {
    req('FCS-5-default-mapping', 'SHOULD', `${position} to ${expected}`, async () => {
      await resize(mobile)
      const h = await ctx.open({ position })
      await expectAnchor(h, expected)
    })
  }

  req('FCS-5-default-mapping', 'SHOULD', 'inline stays inline', async () => {
    await resize(mobile)
    const h = await ctx.open({ position: 'inline' })
    expect(h.dialog()).toBeNull()
  })

  req('FCS-5-mixed-positions', 'SHOULD', 'inline with a positioned mobilePosition', async () => {
    await resize(mobile)
    const h = await ctx.open({ position: 'inline', props: { mobilePosition: 'bottom' } })
    expect(h.dialog()).toBeNull()
  })

  req('FCS-5-mixed-positions', 'SHOULD', 'positioned with an inline mobilePosition', async () => {
    await resize(mobile)
    const h = await ctx.open({ position: 'left', props: { mobilePosition: 'inline' } })
    await expectAnchor(h, 'bottom')
  })

  req('FCS-3-invalid-mobile-position', 'MUST', async () => {
    await resize(mobile)
    const placement = async (props: Partial<SpecProps>) => {
      const h = await ctx.open({ position: 'left', props })
      const { x, y, width, height } = await stableRect(h.dialog()!)
      await h.unmount()
      await sleep(50)
      return { x, y, width, height }
    }
    const notGiven = await placement({})
    expect(await placement({ mobilePosition: 'sideways' as Position })).toEqual(notGiven)
  })

  // ── A position change by the consumer while open ───────────────────
  const changes: Array<[Position, Position]> = [['center', 'inline'], ['inline', 'right'], ['left', 'right']]
  for (const [from, to] of changes) {
    req('FCS-10.1-position-change', 'MUST', `${from} to ${to}`, async () => {
      const result: SubmitResult = { status: 'error', errors: { global: ['No'] } }
      const h = await ctx.open({
        position: from,
        props: { debounceMs: 50, onSubmit: () => result, onCloseStart: () => true },
      })
      h.type('name', 'Grace')
      h.form().requestSubmit()
      await h.settledWith('error')
      await vi.waitFor(() => expect(h.dirtyChange).toHaveBeenCalledTimes(1), wait)
      h.control('email').focus()

      await h.update({ position: to })
      if (to === 'inline') await vi.waitFor(() => expect(h.dialog()).toBeNull(), wait)
      else await expectAnchor(h, to as Anchor)
      await settle()
      await sleep(200)

      expect(h.shown()).toBe(true)
      expect(h.control('name').value).toBe('Grace')
      expect(h.state()).toEqual({ isDirty: true, isSubmitting: false, submitResult: result })
      await vi.waitFor(
        () => expect(h.container().contains(document.activeElement), 'focus stays inside').toBe(true), wait)
      expect(h.dirtyChange).toHaveBeenCalledTimes(1)
      for (const spy of [h.openChange, h.closeStart!, h.closeComplete]) expect(spy).not.toHaveBeenCalled()
      expect(h.submit).toHaveBeenCalledTimes(1)
      h.type('name', 'Ada')
      expect(h.state().isDirty, 'the baseline is unchanged').toBe(false)
    })
  }

  for (const [from, to] of [['center', 'inline'], ['inline', 'right']] as const) {
    req('FCS-10.1-position-change', 'MUST', `${from} to ${to} while submitting`, async () => {
      const submission = deferred<SubmitResult>()
      const h = await ctx.open({ position: from, props: { onSubmit: () => submission.promise } })
      // Submitting from a field leaves focus wherever the implementation keeps it meanwhile.
      h.control('email').focus()
      await ctx.userEvent.keyboard('{Enter}')
      await vi.waitFor(() => expect(h.state().isSubmitting).toBe(true), wait)
      await h.flush()
      await settle()
      const wasInside = h.container().contains(document.activeElement)

      await h.update({ position: to })
      if (to === 'inline') await vi.waitFor(() => expect(h.dialog()).toBeNull(), wait)
      else await expectAnchor(h, to)
      await sleep(200)

      expect(h.state().isSubmitting).toBe(true)
      if (wasInside) {
        await vi.waitFor(
          // An inline container is more than its form: the header and an outside footer belong to it.
          () => expect(h.scope().contains(document.activeElement), 'focus stays inside').toBe(true), wait)
      }
      submission.resolve({ status: 'blocked', reason: 'No' })
      await h.settledWith('blocked')
    })
  }

  for (const [from, to] of [['center', 'right'], ['center', 'inline']] as const) {
    req('FCS-10.1-position-change', 'MUST', `${from} to ${to} keeps a running inactivity timer`, async () => {
      const h = await ctx.open({ position: from, props: { dirtyInactivityMs: 300, onDirtyInactivity: () => {} } })
      const changed = performance.now()
      h.type('name', 'Grace')
      await sleep(150)
      await h.update({ position: to })
      await vi.waitFor(() => expect(h.inactivity).toHaveBeenCalledTimes(1), wait)
      // Neither stopped nor restarted: a restart at the change could not call before 450.
      const elapsed = h.inactivityLog[0]!.at - changed
      expect(elapsed).toBeGreaterThanOrEqual(299)
      expect(elapsed).toBeLessThan(420)
      if (to === 'inline') await vi.waitFor(() => expect(h.dialog()).toBeNull(), wait)
      else await expectAnchor(h, to)
    })
  }

  req('FCS-10-center-modal', 'MUST', 'after a change from inline with focus elsewhere', async () => {
    const h = await ctx.open({ position: 'inline' })
    h.opener.focus()
    await h.update({ position: 'center' })
    await expectAnchor(h, 'center')
    await vi.waitFor(() => expect(h.dialog()!.contains(document.activeElement), 'focus moves in').toBe(true), wait)
  })

  // ── Crossing the breakpoint while open ─────────────────────────────
  const crossing: Partial<SpecProps> = { position: 'right', mobilePosition: 'bottom' }
  const open = (props: Partial<SpecProps> = {}) =>
    ctx.open({ position: 'right', props: { ...crossing, debounceMs: 50, ...props } })

  req('FCS-10.1-responsive-transition', 'MUST', 'in both directions', async () => {
    const h = await open()
    await expectAnchor(h, 'right')
    await resize(mobile)
    await expectAnchor(h, 'bottom')
    await resize(DESKTOP)
    await expectAnchor(h, 'right')
  })

  req('FCS-10.1-responsive-preserve', 'MUST', 'values, isDirty, submitResult and the baseline', async () => {
    const result: SubmitResult = { status: 'error', errors: { global: ['No'] } }
    const h = await open({ onSubmit: () => result })
    h.type('name', 'Grace')
    h.form().requestSubmit()
    await h.settledWith('error')
    for (const [width, anchor] of [[mobile, 'bottom'], [DESKTOP, 'right']] as const) {
      await resize(width)
      await expectAnchor(h, anchor)
      expect(h.control('name').value).toBe('Grace')
      expect(h.state()).toEqual({ isDirty: true, isSubmitting: false, submitResult: result })
    }
    h.type('name', 'Ada')
    expect(h.state().isDirty, 'the baseline is unchanged').toBe(false)
  })

  req('FCS-10.1-responsive-preserve', 'MUST', 'a pending submission', async () => {
    const submission = deferred<SubmitResult>()
    const h = await open({ onSubmit: () => submission.promise })
    h.form().requestSubmit()
    await resize(mobile)
    await expectAnchor(h, 'bottom')
    expect(h.state().isSubmitting).toBe(true)
    submission.resolve({ status: 'blocked', reason: 'No' })
    await h.settledWith('blocked')
  })

  req('FCS-10.1-responsive-no-callbacks', 'MUST', async () => {
    const h = await open({ onCloseStart: () => true })
    h.type('name', 'Grace')
    await vi.waitFor(() => expect(h.dirtyChange).toHaveBeenCalledTimes(1), wait)
    await resize(mobile)
    await expectAnchor(h, 'bottom')
    await resize(DESKTOP)
    await expectAnchor(h, 'right')
    await sleep(300)
    expect(h.dirtyChange).toHaveBeenCalledTimes(1)
    for (const spy of [h.openChange, h.closeStart!, h.closeComplete, h.submit]) expect(spy).not.toHaveBeenCalled()
  })

  req('FCS-10.1-responsive-focus', 'MUST', async () => {
    const h = await open()
    h.control('email').focus()
    for (const [width, anchor] of [[mobile, 'bottom'], [DESKTOP, 'right']] as const) {
      await resize(width)
      await expectAnchor(h, anchor)
      await vi.waitFor(() => expect(h.dialog()!.contains(document.activeElement)).toBe(true), wait)
    }
  })
}
