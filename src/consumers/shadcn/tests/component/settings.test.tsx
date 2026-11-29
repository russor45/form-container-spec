import { describe, expect, it, vi } from 'vitest'
import { page } from 'vitest/browser'
import type { FormContainerHandle } from '@/components/base/form-container'
import { SettingsDialog } from '@/screens/SettingsDialog'
import { axeViolations, mountScreen, openedDialog, stubApi } from './harness'

const button = (name: string) => page.getByRole('button', { name, exact: true })

async function choose(select: string, option: string): Promise<void> {
  await page.getByRole('combobox', { name: select }).click()
  await page.getByRole('option', { name: option }).click()
  await expect.element(page.getByRole('combobox', { name: select })).toHaveTextContent(option)
}

describe('settings dialog', () => {
  it('is a dialog named by its own single heading', async () => {
    mountScreen(SettingsDialog, { open: true, api: stubApi() })
    const dialog = await openedDialog()
    await expect.element(page.getByRole('dialog', { name: 'Application settings' })).toBeInTheDocument()
    expect(dialog.querySelectorAll('h1, h2, h3, h4, h5, h6')).toHaveLength(1)
  })

  it('saves through the footer button outside the form', async () => {
    const api = stubApi()
    mountScreen(SettingsDialog, { open: true, api })
    const dialog = await openedDialog()
    expect(dialog.querySelector('form')!.contains(button('Save').element())).toBe(false)

    await button('Save').click()

    await vi.waitFor(() => expect(api.saveSettings).toHaveBeenCalledWith({ theme: 'light', language: 'en' }))
    await expect.element(page.getByRole('dialog')).not.toBeInTheDocument()
  })

  it('submits the values chosen in shadcn controls', async () => {
    const api = stubApi()
    mountScreen(SettingsDialog, { open: true, api })
    await openedDialog()

    await choose('Theme', 'Dark')
    await page.getByRole('checkbox', { name: 'Notifications' }).click()
    await button('Save').click()

    await vi.waitFor(() =>
      expect(api.saveSettings).toHaveBeenCalledWith({ theme: 'dark', language: 'en', notifications: 'on' }))
  })

  it.each([
    ['a select', () => choose('Theme', 'Dark'), () => choose('Theme', 'Light')],
    [
      'a checkbox',
      () => page.getByRole('checkbox', { name: 'Notifications' }).click(),
      () => page.getByRole('checkbox', { name: 'Notifications' }).click(),
    ],
  ])('reports unsaved changes after changing %s, until it is changed back', async (_, change, revert) => {
    let container: FormContainerHandle | null = null
    mountScreen(SettingsDialog, {
      open: true,
      api: stubApi(),
      ref: (handle: FormContainerHandle | null) => {
        if (handle) container = handle
      },
    })
    await openedDialog()
    expect(container!.isDirty).toBe(false)

    await change()
    await vi.waitFor(() => expect(container!.isDirty).toBe(true))

    await revert()
    await vi.waitFor(() => expect(container!.isDirty).toBe(false))
  })

  it.each([['Cancel', 'cancel'], ['Close', 'close-button']])(
    '%s asks to close with reason %s',
    async (name, reason) => {
      const onOpenChange = vi.fn()
      mountScreen(SettingsDialog, { open: true, api: stubApi(), onOpenChange })
      await openedDialog()

      await button(name).click()

      expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false, { reason })
      await expect.element(page.getByRole('dialog')).not.toBeInTheDocument()
    },
  )

  it('shows a server failure as text', async () => {
    const api = stubApi({ saveSettings: vi.fn(() => Promise.reject(new TypeError('x'))) })
    mountScreen(SettingsDialog, { open: true, api })
    await openedDialog()

    await button('Save').click()

    await expect.element(page.getByRole('dialog'))
      .toHaveTextContent('Could not reach the server. Check your connection and try again.')
  })

  it('has no axe violations', async () => {
    mountScreen(SettingsDialog, { open: true, api: stubApi() })
    expect(await axeViolations(await openedDialog())).toEqual([])
  })
})
