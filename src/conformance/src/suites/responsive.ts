/** Responsive positioning (§5, §10.1). */
import type { Position, ProtocolProps, SubmitResult } from '../adapter.js'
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

  const swapping: Partial<ProtocolProps> = { position: 'left', mobilePosition: 'right' }

  req('FCP-5-mobile-position', 'MUST', async () => {
    const h = await ctx.open({ position: 'left', props: swapping })
    await expectAnchor(h, 'left')
    await resize(mobile)
    await expectAnchor(h, 'right')
  })

  req('FCP-5-breakpoint-definition', 'MUST', async () => {
    await resize(breakpoint - 1)
    const h = await ctx.open({ position: 'left', props: swapping })
    await expectAnchor(h, 'right')
    await resize(breakpoint)
    await expectAnchor(h, 'left')
  })

  req('FCP-5-default-breakpoint', 'SHOULD', async () => {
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
    req('FCP-5-default-mapping', 'SHOULD', `${position} to ${expected}`, async () => {
      await resize(mobile)
      const h = await ctx.open({ position })
      await expectAnchor(h, expected)
    })
  }

  req('FCP-5-default-mapping', 'SHOULD', 'inline stays inline', async () => {
    await resize(mobile)
    const h = await ctx.open({ position: 'inline' })
    expect(h.dialog()).toBeNull()
  })

  req('FCP-5-mixed-positions', 'SHOULD', 'inline with a positioned mobilePosition', async () => {
    await resize(mobile)
    const h = await ctx.open({ position: 'inline', props: { mobilePosition: 'bottom' } })
    expect(h.dialog()).toBeNull()
  })

  req('FCP-5-mixed-positions', 'SHOULD', 'positioned with an inline mobilePosition', async () => {
    await resize(mobile)
    const h = await ctx.open({ position: 'left', props: { mobilePosition: 'inline' } })
    await expectAnchor(h, 'bottom')
  })

  // ── Crossing the breakpoint while open ─────────────────────────────
  const crossing: Partial<ProtocolProps> = { position: 'right', mobilePosition: 'bottom' }
  const open = (props: Partial<ProtocolProps> = {}) =>
    ctx.open({ position: 'right', props: { ...crossing, debounceMs: 50, ...props } })

  req('FCP-10.1-responsive-transition', 'MUST', 'in both directions', async () => {
    const h = await open()
    await expectAnchor(h, 'right')
    await resize(mobile)
    await expectAnchor(h, 'bottom')
    await resize(DESKTOP)
    await expectAnchor(h, 'right')
  })

  req('FCP-10.1-responsive-preserve', 'MUST', 'values, isDirty, submitResult and the baseline', async () => {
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

  req('FCP-10.1-responsive-preserve', 'MUST', 'a pending submission', async () => {
    const submission = deferred<SubmitResult>()
    const h = await open({ onSubmit: () => submission.promise })
    h.form().requestSubmit()
    await resize(mobile)
    await expectAnchor(h, 'bottom')
    expect(h.state().isSubmitting).toBe(true)
    submission.resolve({ status: 'blocked', reason: 'No' })
    await h.settledWith('blocked')
  })

  req('FCP-10.1-responsive-no-callbacks', 'MUST', async () => {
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

  req('FCP-10.1-responsive-focus', 'MUST', async () => {
    const h = await open()
    h.control('email').focus()
    for (const [width, anchor] of [[mobile, 'bottom'], [DESKTOP, 'right']] as const) {
      await resize(width)
      await expectAnchor(h, anchor)
      await vi.waitFor(() => expect(h.dialog()!.contains(document.activeElement)).toBe(true), wait)
    }
  })
}
