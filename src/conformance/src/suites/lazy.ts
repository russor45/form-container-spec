/** Lazy content (§9). */
import type { Context } from '../context.js'
import { sleep } from '../dom.js'

export function lazy(ctx: Context): void {
  const { req, expect } = ctx

  for (const position of ['center', 'inline'] as const) {
    req('FCP-9-lazy', 'SHOULD', position, async () => {
      const h = await ctx.mount({ position, props: { open: false, lazy: true } })
      await sleep(200)
      expect(h.renders.content, 'content renderer calls').toBe(0)
      expect(h.maybeForm()?.querySelector('[name="name"]') ?? null).toBeNull()
      await h.update({ open: true })
      await h.opened()
      expect(h.control('name')).toBeTruthy()
    })
  }
}
