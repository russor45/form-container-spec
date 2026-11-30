/** The six positions and where each is placed (§3, §10, §10.1). */
import type { Position } from '../adapter.js'
import type { Context } from '../context.js'
import { anchored, DIALOG_SELECTOR, sleep, stableRect, type Anchor } from '../dom.js'

const POSITIONS: Position[] = ['center', 'left', 'right', 'top', 'bottom', 'inline']
const PLACEMENTS: Anchor[] = ['center', 'left', 'right', 'top', 'bottom']

export function positions(ctx: Context): void {
  const { req, expect, vi, wait } = ctx

  for (const position of POSITIONS) {
    req('FCS-3-six-positions', 'MUST', position, async () => {
      const h = await ctx.open({ position })
      expect(h.shown()).toBe(true)
      expect(h.dialog() === null, 'only inline is not a dialog').toBe(position === 'inline')
    })
  }

  for (const placement of PLACEMENTS) {
    req('FCS-3-position-pattern', 'MUST', placement, async () => {
      const h = await ctx.open({ position: placement as Position })
      await vi.waitFor(async () => {
        const rect = await stableRect(h.dialog()!)
        expect(anchored(rect, placement), `anchored ${placement}: ${JSON.stringify(rect)}`).toBe(true)
      }, wait)
    })
  }

  req('FCS-3-position-pattern', 'MUST', 'inline', async () => {
    const h = await ctx.open({ position: 'inline' })
    expect(h.host.contains(h.form())).toBe(true)
    expect(h.form().closest(DIALOG_SELECTOR)).toBeNull()
  })

  req('FCS-3-invalid-position', 'MUST', 'the last valid value stays in effect', async () => {
    const h = await ctx.open({ position: 'right' })
    try {
      await h.update({ position: 'sideways' as Position })
    } catch {
      return // Rejected.
    }
    await sleep(300)
    await vi.waitFor(async () => expect(anchored(await stableRect(h.dialog()!), 'right')).toBe(true), wait)
  })

  req('FCS-3-invalid-position', 'MUST', 'center if there has been no valid value', async () => {
    let h
    try {
      h = await ctx.mount({ position: 'sideways' as Position })
    } catch {
      return // Rejected.
    }
    await sleep(300)
    // Ignored: `center` applies.
    const found = h
    await vi.waitFor(async () => expect(anchored(await stableRect(found.dialog()!), 'center')).toBe(true), wait)
    await h.update({ position: 'left' })
    await h.opened({ focus: false })
    await vi.waitFor(async () => expect(anchored(await stableRect(h!.dialog()!), 'left')).toBe(true), wait)
  })
}
