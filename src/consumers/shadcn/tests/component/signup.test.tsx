import { describe, expect, it, vi } from 'vitest'
import { page } from 'vitest/browser'
import type { SubmitResult } from '@/components/base/form-container'
import type { Api } from '@/lib/fakeApi'
import { ApiError } from '@/lib/submit'
import { SignUpDialog } from '@/screens/SignUpDialog'
import { axeViolations, mountScreen, openedDialog, sleep, stubApi } from './harness'

const submit = () => page.getByRole('button', { name: 'Create account', exact: true })
const input = (name: string) => document.querySelector<HTMLInputElement>(`input[name="${name}"]`)!
const alert = () => document.querySelector('[role="status"] [role="alert"]')

async function open(createAccount?: Api['createAccount'], timeoutMs?: number) {
  const api = stubApi(createAccount ? { createAccount: vi.fn(createAccount) } : {})
  mountScreen(SignUpDialog, { open: true, api, timeoutMs })
  const dialog = await openedDialog()
  return { api, dialog }
}

async function fill(confirmation = 'correct horse'): Promise<void> {
  await page.getByLabelText('Email').fill('ada@example.com')
  await page.getByLabelText('Password', { exact: true }).fill('correct horse')
  await page.getByLabelText('Confirm password').fill(confirmation)
}

/** The element that describes the field, which is where its message has to be. */
function description(name: string): HTMLElement | null {
  const id = input(name).getAttribute('aria-describedby')
  return id ? document.getElementById(id) : null
}

describe('sign-up dialog', () => {
  it('is a dialog named Create account', async () => {
    await open()
    await expect.element(page.getByRole('dialog', { name: 'Create account' })).toBeInTheDocument()
  })

  it('creates the account and closes', async () => {
    const { api } = await open()
    await fill()

    await submit().click()

    await vi.waitFor(() => expect(api.createAccount).toHaveBeenCalledWith({
      email: 'ada@example.com',
      password: 'correct horse',
      confirmPassword: 'correct horse',
    }))
    await expect.element(page.getByRole('dialog')).not.toBeInTheDocument()
  })

  it('lets the browser block invalid fields', async () => {
    const { api } = await open()

    await submit().click()
    await sleep(50)

    expect(input('email').validity.valueMissing).toBe(true)
    expect(api.createAccount).not.toHaveBeenCalled()
  })

  it('shows a mismatch next to the confirm field', async () => {
    const { api } = await open()
    await fill('something else')

    await submit().click()

    await expect.element(page.getByText('Passwords do not match.')).toBeVisible()
    expect(description('confirmPassword')?.textContent?.trim()).toBe('Passwords do not match.')
    expect(input('confirmPassword').getAttribute('aria-invalid')).toBe('true')
    expect(input('email').hasAttribute('aria-invalid')).toBe(false)
    expect(api.createAccount).not.toHaveBeenCalled()
  })

  it('shows a server error for a field next to that field', async () => {
    await open(() => Promise.reject(new ApiError('That email is already registered.', 'email')))
    await fill()

    await submit().click()

    await expect.element(page.getByText('That email is already registered.')).toBeVisible()
    expect(description('email')?.textContent?.trim()).toBe('That email is already registered.')
    expect(input('email').getAttribute('aria-invalid')).toBe('true')
    expect(alert()).toBeNull()
  })

  it('shows global messages in the notifications region', async () => {
    await open(() => Promise.reject(new ApiError('Sign-ups are paused.')))
    await fill()

    await submit().click()

    await vi.waitFor(() => expect(alert()?.textContent).toContain('Sign-ups are paused.'))
  })

  // Field errors sit outside any live region, so a screen reader would otherwise hear nothing.
  it('announces that fields need attention when no other message does', async () => {
    await open()
    await fill('something else')

    await submit().click()

    await expect.element(page.getByRole('status')).toHaveTextContent('Check the highlighted fields.')
    await expect.element(page.getByText('Check the highlighted fields.')).toHaveClass('sr-only')
    expect(alert()).toBeNull()
  })

  it.each<[string, SubmitResult, string]>([
    [
      'a field the form does not have',
      { status: 'error', errors: { fields: { referral: 'Code expired.' } } },
      'referral: Code expired.',
    ],
    ['a blocked submission', { status: 'blocked', reason: 'Invitation required.' }, 'Invitation required.'],
  ])('shows a message for %s', async (_, result, text) => {
    await open((() => Promise.resolve(result)) as unknown as Api['createAccount'])
    await fill()

    await submit().click()

    await expect.element(page.getByText(text)).toBeVisible()
  })

  it('becomes usable again with a message when the server hangs', async () => {
    const { dialog } = await open(() => new Promise(() => {}), 100)
    await fill()

    await submit().click()

    await expect.element(page.getByText('The server took too long to respond. Try again.')).toBeVisible()
    await vi.waitFor(() => expect(dialog.querySelector('form')!.hasAttribute('aria-busy')).toBe(false))
    await expect.element(submit()).not.toHaveAttribute('aria-disabled')
    await page.getByLabelText('Email').fill('grace@example.com')
    expect(input('email').value).toBe('grace@example.com')
  })

  it('has no axe violations after an error', async () => {
    const { dialog } = await open(() => Promise.reject(new ApiError('Sign-ups are paused.')))
    await fill('something else')
    await submit().click()
    await expect.element(page.getByText('Passwords do not match.')).toBeVisible()

    expect(await axeViolations(dialog)).toEqual([])
  })
})
