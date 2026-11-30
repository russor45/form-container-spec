/** A change between inline and positioned moves one form, instead of building another (§10.1). */
import { createPortal } from 'react-dom'
import { describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { closed, control, dialog, form, mount, opened, query, sleep, type } from './harness.js'

const inside = (): boolean => form().contains(document.activeElement)

describe('a position change while open', () => {
  it('keeps the same form elements, their values and focus, both ways', async () => {
    const t = mount({ props: { position: 'inline' } })
    await vi.waitFor(() => expect(t.api.state).toBe('idle'))
    type('name', 'Grace')
    const input = control('name')
    input.focus()
    for (const position of ['center', 'inline', 'right'] as const) {
      await t.rerender({ position })
      await vi.waitFor(() => expect(document.querySelector('[role="dialog"]') !== null).toBe(position !== 'inline'))
      await vi.waitFor(() => expect(document.activeElement).toBe(input))
      expect(control('name')).toBe(input)
      expect(input.value).toBe('Grace')
    }
    expect(t.events.openChange).not.toHaveBeenCalled()
  })

  it('does not return focus to the opener while the container stays open', async () => {
    const t = mount({ props: { position: 'center', open: false } })
    await t.rerender({ open: true })
    await opened(t)
    control('email').focus()
    await t.rerender({ position: 'inline' })
    await sleep(100)
    expect(inside()).toBe(true)
    expect(document.activeElement).not.toBe(t.opener)
  })

  it('returns focus to the opener of an inline opening when it closes positioned', async () => {
    const t = mount({ props: { position: 'inline', open: false } })
    await t.rerender({ open: true })
    await vi.waitFor(() => expect(t.api.state).toBe('idle'))
    control('name').focus()
    await t.rerender({ position: 'center' })
    await vi.waitFor(() => expect(dialog().contains(document.activeElement)).toBe(true))
    await sleep(20)
    await t.rerender({ open: false })
    await closed(t)
    await vi.waitFor(() => expect(document.activeElement).toBe(t.opener))
  })
})

describe('the content of a positioned container', () => {
  it('can be clicked without requesting closure, after a position change too', async () => {
    const t = mount({ props: { position: 'inline' } })
    await vi.waitFor(() => expect(t.api.state).toBe('idle'))
    await t.rerender({ position: 'center' })
    await opened(t)
    await userEvent.click(control('email'))
    await userEvent.click(query('[data-fc-region="header"] h2'))
    await sleep(50)
    expect(t.events.openChange).not.toHaveBeenCalled()
  })

  it('includes what the content portals elsewhere', async () => {
    const t = mount({
      slots: {
        content: (
          <>
            <input name="name" aria-label="Name" />
            {createPortal(
              <button type="button" id="popup" style={{ position: 'fixed', left: 4, bottom: 4, zIndex: 100, pointerEvents: 'auto' }}>
                Popup
              </button>,
              document.body,
            )}
          </>
        ),
      },
    })
    await opened(t)
    await userEvent.click(query('#popup'))
    await sleep(50)
    expect(t.events.openChange).not.toHaveBeenCalled()
  })

  it('still reaches event handlers given to the container', async () => {
    const clicked = vi.fn()
    const t = mount({ props: { onClick: clicked } })
    await opened(t)
    await userEvent.click(control('email'))
    expect(clicked).toHaveBeenCalledTimes(1)
  })
})
