import { describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { App } from '@/app'
import { axeViolations, mountScreen, openedDialog } from './harness.js'

const button = (name: string) => page.getByRole('button', { name, exact: true })

describe('app', () => {
  it.each(['Settings', 'Edit profile', 'Create account'])(
    'opens %s and returns focus to its button on close',
    async (name) => {
      await mountScreen(App, {})
      const trigger = button(name).element()
      await button(name).click()
      await openedDialog()

      await userEvent.keyboard('{Escape}')

      await expect.element(page.getByRole('dialog')).not.toBeInTheDocument()
      await expect.poll(() => document.activeElement).toBe(trigger)
    },
  )

  it('opens the record editor in the page', async () => {
    const { host } = await mountScreen(App, {})

    await button('Edit').click()

    await expect.element(page.getByRole('textbox', { name: 'City' })).toHaveValue('London')
    expect(await axeViolations(host)).toEqual([])
  })

  it('has no axe violations on the page', async () => {
    const { host } = await mountScreen(App, {})
    await expect.element(page.getByRole('heading', { level: 1 })).toBeVisible()
    expect(await axeViolations(host)).toEqual([])
  })
})
