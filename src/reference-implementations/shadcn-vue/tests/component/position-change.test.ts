/** A change between inline and positioned moves one form, instead of building another (§10.1). */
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
      t.props.position = position
      await vi.waitFor(() => expect(document.querySelector('[role="dialog"]') !== null).toBe(position !== 'inline'))
      await vi.waitFor(() => expect(document.activeElement).toBe(input))
      await sleep(50)
      expect(document.activeElement).toBe(input)
      expect(control('name')).toBe(input)
      expect(input.value).toBe('Grace')
    }
    expect(t.events.openChange).not.toHaveBeenCalled()
  })

  it('does not return focus to the opener while the container stays open', async () => {
    const t = mount({ props: { position: 'center', open: false } })
    t.props.open = true
    await opened(t)
    control('email').focus()
    t.props.position = 'inline'
    await sleep(100)
    expect(inside()).toBe(true)
    expect(document.activeElement).not.toBe(t.opener)
  })

  it('returns focus to the opener of an inline opening when it closes positioned', async () => {
    const t = mount({ props: { position: 'inline', open: false } })
    t.props.open = true
    await vi.waitFor(() => expect(t.api.state).toBe('idle'))
    control('name').focus()
    t.props.position = 'center'
    await vi.waitFor(() => expect(dialog().contains(document.activeElement)).toBe(true))
    await sleep(20)
    t.props.open = false
    await closed(t)
    await vi.waitFor(() => expect(document.activeElement).toBe(t.opener))
  })

  it('lets the content of a positioned container be clicked without requesting closure', async () => {
    const t = mount({ props: { position: 'inline' } })
    await vi.waitFor(() => expect(t.api.state).toBe('idle'))
    t.props.position = 'center'
    await opened(t)
    await userEvent.click(control('email'))
    await userEvent.click(query('[data-fc-region="header"] h2'))
    await sleep(50)
    expect(t.events.openChange).not.toHaveBeenCalled()
  })
})
