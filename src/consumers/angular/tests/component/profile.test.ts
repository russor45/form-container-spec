import { describe, expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { EditProfilePanel } from '@/screens/edit-profile-panel'
import { axeViolations, mountScreen, openedDialog, stubApi } from './harness.js'

const profile = { firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com' }
const button = (name: string) => page.getByRole('button', { name, exact: true })
const firstName = () => page.getByRole('textbox', { name: 'First name' })

async function open() {
  const onCloseRequest = vi.fn()
  const api = stubApi()
  const screen = await mountScreen(EditProfilePanel, { open: true, profile, api }, { onCloseRequest })
  const dialog = await openedDialog()
  return { ...screen, api, dialog, onCloseRequest }
}

describe('edit profile panel', () => {
  it('saves the edited profile', async () => {
    const { api } = await open()
    await firstName().fill('Grace')

    await button('Save').click()

    await vi.waitFor(() => expect(api.saveProfile).toHaveBeenCalledWith({ ...profile, firstName: 'Grace', bio: '' }))
  })

  it.each([
    ['Escape', () => userEvent.keyboard('{Escape}')],
    ['Cancel', () => button('Cancel').click()],
  ])('keeps unsaved changes when %s is used', async (_, attempt) => {
    const { onCloseRequest } = await open()
    await firstName().fill('Grace')

    await attempt()

    await expect.element(page.getByRole('dialog', { name: 'Edit profile' })).toBeInTheDocument()
    await expect.element(firstName()).toHaveValue('Grace')
    expect(onCloseRequest).not.toHaveBeenCalled()
  })

  it('discards changes with the keyboard alone', async () => {
    const { props } = await open()
    await firstName().fill('Grace')

    const focused = () => document.activeElement?.textContent?.trim()
    for (let presses = 0; presses < 10 && focused() !== 'Discard changes'; presses++) await userEvent.tab()
    expect(focused()).toBe('Discard changes')
    await userEvent.keyboard('{Enter}')
    await expect.element(page.getByRole('dialog')).not.toBeInTheDocument()

    props['open'] = true
    await openedDialog()
    await expect.element(firstName()).toHaveValue('Ada')
  })

  it('closes on Cancel when nothing changed', async () => {
    const { onCloseRequest } = await open()

    await button('Cancel').click()

    expect(onCloseRequest).toHaveBeenCalledExactlyOnceWith({ reason: 'cancel' })
    await expect.element(page.getByRole('dialog')).not.toBeInTheDocument()
  })

  it('is anchored to the right edge on a wide viewport', async () => {
    const { dialog } = await open()

    await vi.waitFor(() => {
      const box = dialog.getBoundingClientRect()
      expect(box.right).toBeCloseTo(1280, 0)
      expect(box.height).toBeCloseTo(800, 0)
      expect(box.width).toBeLessThan(1280)
    })
  })

  it('moves to the bottom edge on a narrow viewport', async () => {
    await page.viewport(500, 800)
    const { dialog } = await open()

    await vi.waitFor(() => {
      const box = dialog.getBoundingClientRect()
      expect(box.bottom).toBeCloseTo(800, 0)
      expect(box.width).toBeCloseTo(500, 0)
    })
  })

  it('has no axe violations', async () => {
    const { dialog } = await open()
    expect(await axeViolations(dialog)).toEqual([])
  })
})
