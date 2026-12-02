/** Focus movement of positioned containers (§8, §8.1). */
import type { HarnessOptions, Context, Harness } from '../context.js'
import { sleep } from '../dom.js'
import { content, field } from '../fixtures.js'
import { el } from '../nodes.js'

const POSITIONED = ['center', 'left', 'right', 'top', 'bottom'] as const

export function focus(ctx: Context): void {
  const { req, expect, vi, wait } = ctx

  /** Mounts without waiting for focus, which is what these tests judge. */
  async function shown(options: HarnessOptions = {}): Promise<Harness> {
    const h = await ctx.mount(options)
    await h.opened({ focus: false })
    return h
  }

  const focused = (element: () => Element | null) =>
    vi.waitFor(() => expect(document.activeElement).toBe(element()), wait)

  for (const position of POSITIONED) {
    req('FCS-8.1-focus-inside', 'MUST', position, async () => {
      const h = await ctx.mount({ position, props: { open: false } })
      h.opener.focus()
      await h.update({ open: true })
      await vi.waitFor(() => expect(h.dialog()?.contains(document.activeElement)).toBe(true), wait)
    })

    req('FCS-8.1-focus-return', 'SHOULD', position, async () => {
      const h = await ctx.open({ position })
      h.actions.requestClose('cancel')
      await h.closed()
      await focused(() => h.opener)
    })
  }

  req('FCS-8-initial-state', 'MUST', 'mounting open moves focus inside without callbacks', async () => {
    const h = await shown()
    await vi.waitFor(() => expect(h.dialog()?.contains(document.activeElement)).toBe(true), wait)
    await sleep(100)
    expect(h.openChange).not.toHaveBeenCalled()
    expect(h.closeComplete).not.toHaveBeenCalled()
  })

  req('FCS-8.1-focus-autofocus', 'SHOULD', async () => {
    const h = await shown({
      slots: { content: content(field('First', 'first'), field('Second', 'second', { autofocus: true })) },
    })
    await focused(() => h.control('second'))
  })

  req('FCS-8.1-focus-first', 'SHOULD', async () => {
    const h = await shown({ slots: { content: content(field('First', 'first'), field('Second', 'second')) } })
    await focused(() => h.control('first'))
  })

  req('FCS-8.1-focus-first', 'SHOULD', 'an editing host comes first', async () => {
    const h = await shown({
      slots: { content: content(el('div', { id: 'fcs-editor', contenteditable: 'true' }, 'Notes'), field('Second', 'second')) },
    })
    await focused(() => document.getElementById('fcs-editor'))
    expect(h.control('second')).not.toBeNull()
  })

  req('FCS-8.1-focus-container', 'MUST', 'only the footer is focusable', async () => {
    const h = await shown({
      slots: {
        header: (data) => el('h2', { id: data.titleId ?? '' }, 'Notice'),
        content: content(el('p', {}, 'Nothing to focus here.')),
      },
    })
    await focused(() => h.dialog())
  })

  for (const position of ['center', 'right'] as const) {
    req('FCS-8.1-focus-container', 'MUST', position, async () => {
      // Nothing anywhere in the container can take focus.
      const h = await shown({
        position,
        slots: {
          header: (data) => el('h2', { id: data.titleId ?? '' }, 'Notice'),
          content: content(el('p', {}, 'Nothing to focus here.')),
          footer: () => [],
        },
      })
      await focused(() => h.dialog())
      const dialog = h.dialog()!
      if (dialog instanceof HTMLDialogElement) expect(dialog.hasAttribute('tabindex')).toBe(false)
      else expect(dialog.getAttribute('tabindex')).toBe('-1')
    })
  }
}
