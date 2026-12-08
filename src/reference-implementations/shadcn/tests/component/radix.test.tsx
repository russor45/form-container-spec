import { describe, expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { FormContainerDescription } from '../../registry/new-york-v4/ui/form-container/index.js'
import { button, closed, control, deferred, dialog, mount, opened, query, region, sleep } from './harness.js'

const overlay = (): HTMLElement => query('[data-fc-overlay]')
/** A point on the overlay, away from the centred dialog. */
const corner = { position: { x: 5, y: 5 } }

describe('Radix title and description', () => {
  it('labels the dialog with the default heading and has no description by default', async () => {
    const t = mount({ props: { title: 'Edit profile' } })
    await opened(t)
    expect(dialog().getAttribute('aria-labelledby')).toBe(t.api.titleId)
    expect(query(`[id="${t.api.titleId}"]`).tagName).toBe('H2')
    expect(dialog().hasAttribute('aria-describedby')).toBe(false)
  })

  it('renders a hidden, unreferenced Dialog.Title for Radix only', async () => {
    const t = mount({ props: { title: 'Edit profile' } })
    await opened(t)
    const anchors = Array.from(dialog().querySelectorAll('span[hidden][id]'))
    expect(anchors).toHaveLength(1)
    const [anchor] = anchors
    expect(anchor!.getAttribute('role')).toBeNull()
    expect(anchor!.textContent).toBe('')
    expect(document.querySelector(`[aria-labelledby~="${anchor!.id}"]`)).toBeNull()
    expect(dialog().querySelectorAll('h1, h2, h3, h4, h5, h6')).toHaveLength(1)
  })

  it('takes its accessible name from a custom header heading', async () => {
    const t = mount({ slots: { header: ({ titleId }) => <h2 id={titleId}>Custom heading</h2> } })
    await opened(t)
    expect(page.getByRole('dialog', { name: 'Custom heading' }).elements()).toEqual([dialog()])
  })

  it('is described by the description', async () => {
    const t = mount({ props: { description: 'Shown to others.' } })
    await opened(t)
    const id = dialog().getAttribute('aria-describedby')!
    expect(query(`[id="${id}"]`).textContent).toBe('Shown to others.')
  })

  it('is described by a description placed in the content', async () => {
    const t = mount({
      slots: { content: <><FormContainerDescription>Details.</FormContainerDescription><input name="a" aria-label="A" /></> },
    })
    await opened(t)
    await vi.waitFor(() => expect(dialog().getAttribute('aria-describedby')).toBeTruthy())
    expect(query(`[id="${dialog().getAttribute('aria-describedby')}"]`).textContent).toBe('Details.')
  })
})

describe('dismissal', () => {
  it('requests closure on Escape but not while composing text', async () => {
    const t = mount({ applyOpenChange: false })
    await opened(t)
    const escape = (isComposing: boolean) =>
      control('name').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', isComposing, bubbles: true }))
    escape(true)
    expect(t.events.openChange).not.toHaveBeenCalled()
    escape(false)
    expect(t.events.openChange.mock.calls).toEqual([[false, { reason: 'escape' }]])
  })

  it('requests closure on a primary click outside, but not a context-menu click', async () => {
    const t = mount({ applyOpenChange: false })
    await opened(t)
    await userEvent.click(overlay(), { ...corner, button: 'right' })
    await sleep(20)
    await userEvent.click(overlay(), { ...corner, modifiers: ['Control'] })
    await sleep(20)
    expect(t.events.openChange).not.toHaveBeenCalled()
    await userEvent.click(overlay(), corner)
    await vi.waitFor(() => expect(t.events.openChange.mock.calls).toEqual([[false, { reason: 'outside' }]]))
  })

  it('ignores outside clicks when closeOnInteractOutside is false', async () => {
    const t = mount({ props: { closeOnInteractOutside: false } })
    await opened(t)
    await userEvent.click(overlay(), corner)
    await sleep(50)
    expect(t.events.openChange).not.toHaveBeenCalled()
    expect(t.api.state).toBe('idle')
  })

  it('stays open until the consumer changes open', async () => {
    const t = mount({ applyOpenChange: false })
    await opened(t)
    await userEvent.keyboard('{Escape}')
    await userEvent.click(button('Close'))
    await sleep(30)
    expect(t.api.state).toBe('idle')
    expect(dialog()).toBeTruthy()
  })
})

describe('focus', () => {
  it('keeps focus inside when the page behind is focused straight after opening', async () => {
    const t = mount()
    await opened(t)
    t.opener.focus()
    expect(dialog().contains(document.activeElement)).toBe(true)
  })

  it('returns focus to the opener once the exit has completed', async () => {
    const t = mount({ props: { open: false } })
    t.opener.focus()
    await t.rerender({ open: true })
    await opened(t)
    await t.rerender({ open: false })
    await closed(t)
    await vi.waitFor(() => expect(document.activeElement).toBe(t.opener))
    expect(document.body.style.pointerEvents).toBe('')
  })

  it('leaves focus where the consumer put it on close', async () => {
    const t = mount({ props: { open: false } })
    const elsewhere = document.createElement('button')
    elsewhere.textContent = 'Elsewhere'
    document.body.prepend(elsewhere)
    t.opener.focus()
    await t.rerender({ open: true, onCloseComplete: () => elsewhere.focus() })
    await opened(t)
    await t.rerender({ open: false })
    await closed(t)
    await sleep(30)
    expect(document.activeElement).toBe(elsewhere)
  })

  it('holds focus on the container during a submission and restores it', async () => {
    const gate = deferred<unknown>()
    const t = mount()
    await opened(t)
    t.events.submit.mockReturnValue(gate.promise)
    control('name').focus()
    await userEvent.keyboard('{Enter}')
    await vi.waitFor(() => expect(region('content').inert).toBe(true))
    expect(document.activeElement).toBe(dialog())
    gate.resolve({ status: 'blocked', reason: 'no' })
    await vi.waitFor(() => expect(document.activeElement).toBe(control('name')))
  })

  it('restores focus after a submission that settles before a render', async () => {
    const t = mount()
    await opened(t)
    t.events.submit.mockImplementation(() => Promise.resolve({ status: 'blocked', reason: 'no' }))
    control('name').focus()
    await userEvent.keyboard('{Enter}')
    await vi.waitFor(() => expect(region('notifications').textContent).toContain('no'))
    await sleep(20)
    expect(document.activeElement).toBe(control('name'))
  })
})
