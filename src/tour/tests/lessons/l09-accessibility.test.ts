import { describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import { accessibility } from '../../src/lessons/09-accessibility.ts'
import { closeComplete, demoRoot, expectNoAxeViolations, fcsIn, mountLesson, settle, wait } from '../helpers.ts'

async function openFromButton() {
  const mounted = await mountLesson(accessibility)
  const demo = demoRoot(mounted.root, 'fcs')
  const opener = demo.querySelector<HTMLButtonElement>('[data-open]')!
  opener.focus()
  await userEvent.keyboard('{Enter}')
  await settle(demo)
  await wait(50)
  const el = fcsIn(mounted.root)
  return { ...mounted, el, opener, dialog: el.querySelector('dialog')! }
}

describe('lesson 9: Accessibility you did not have to write', () => {
  it('moves focus in, traps Tab, and returns focus to the opener', async () => {
    const { el, opener, dialog } = await openFromButton()
    expect(dialog.contains(document.activeElement)).toBe(true)
    for (let i = 0; i < 30; i++) {
      await userEvent.keyboard('{Tab}')
      expect(dialog.contains(document.activeElement), `tab ${i}`).toBe(true)
    }
    const closed = closeComplete(el)
    el.requestClose('cancel')
    await closed
    expect(document.activeElement).toBe(opener)
  })

  it('Escape inside the open popover closes only the popover; the next Escape closes the dialog', async () => {
    const { el, dialog } = await openFromButton()
    const help = el.querySelector<HTMLButtonElement>('button[popovertarget]')!
    await userEvent.click(help)
    const popover = el.querySelector<HTMLElement>('[popover]')!
    expect(popover.matches(':popover-open')).toBe(true)
    popover.querySelector<HTMLAnchorElement>('a')!.focus()
    await userEvent.keyboard('{Escape}')
    await wait(30)
    expect(popover.matches(':popover-open')).toBe(false)
    expect(dialog.open).toBe(true)
    expect(el.open).toBe(true)
    const closed = closeComplete(el)
    await userEvent.keyboard('{Escape}')
    await closed
    expect(el.open).toBe(false)
  })

  it('names the dialog by its title', async () => {
    const { dialog, root } = await openFromButton()
    const title = document.getElementById(dialog.getAttribute('aria-labelledby')!)!
    expect(title.textContent!.trim()).toBe('Profile')
    await expectNoAxeViolations(dialog)
    expect(root.querySelector('[data-announced]')).not.toBeNull()
  })

  it('mirrors what the live region announced', async () => {
    const { el, root } = await openFromButton()
    el.querySelector('form')!.requestSubmit()
    await wait(100)
    await settle(root)
    expect(root.querySelector('[data-announced]')!.textContent).toContain('Please add a display name.')
  })
})
