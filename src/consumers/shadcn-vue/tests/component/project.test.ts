import { describe, expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import type { Api } from '@/lib/fakeApi'
import { ApiError } from '@/lib/submit'
import NewProjectSheet from '@/screens/NewProjectSheet.vue'
import { axeViolations, mountScreen, openedDialog, sleep, stubApi } from './harness.js'

// The screen applies the reference README's "Using a form library" pattern: the container reads
// vee-validate's values through `getValues` (VV-14). Tests named after a VEE-VALIDATE-FINDINGS.md
// entry check the gap that entry describes; every one now passes.

interface Screen {
  isDirty: boolean
  formDirty: boolean
}

const button = (name: string) => page.getByRole('button', { name, exact: true })
const submit = () => button('Create project')
const plan = () => page.getByRole('combobox', { name: 'Plan' })
const terms = () => page.getByRole('checkbox', { name: 'I accept the terms of service' })
const notifications = () => document.querySelector('[data-fc-region="notifications"]')!
const fieldMessages = () =>
  Array.from(document.querySelectorAll('[data-slot="form-message"]'), (message) => message.textContent?.trim())

async function open(createProject?: Api['createProject'], formKey?: string) {
  const api = stubApi(createProject ? { createProject: vi.fn(createProject) } : {})
  let screen: Screen | null = null
  const mounted = mountScreen(NewProjectSheet, {
    open: true,
    api,
    formKey,
    ref: (instance: unknown) => {
      screen = instance as Screen | null
    },
  })
  const dialog = await openedDialog()
  return { ...mounted, api, dialog, screen: () => screen! }
}

async function choosePlan(option: string): Promise<void> {
  await plan().click()
  await page.getByRole('option', { name: option }).click()
  await expect.element(plan()).toHaveTextContent(option)
}

async function fill({ name = 'Apollo', email = 'ada@example.com' } = {}): Promise<void> {
  await page.getByLabelText('Name').fill(name)
  await page.getByLabelText('Billing email').fill(email)
  await page.getByLabelText('Seats').fill('3')
  await choosePlan('Team')
  await page.getByLabelText('Start date').fill('2027-01-01')
  await page.getByLabelText('End date').fill('2027-02-01')
  await terms().click()
}

/** The text of the elements that describe the control. */
function description(control: Element): string {
  const ids = control.getAttribute('aria-describedby')?.split(/\s+/) ?? []
  return ids.map((id) => document.getElementById(id)?.textContent?.trim() ?? '').join(' ').trim()
}

describe('new project sheet (vee-validate + zod)', () => {
  it('is a dialog named New project that focuses the first field', async () => {
    await open()
    await expect.element(page.getByRole('dialog', { name: 'New project' })).toBeInTheDocument()
    await expect.element(page.getByLabelText('Name')).toHaveFocus()
  })

  it("creates the project with vee-validate's typed values", async () => {
    const { api } = await open()
    await fill()

    await submit().click()

    await vi.waitFor(() => expect(api.createProject).toHaveBeenCalledWith({
      name: 'Apollo',
      email: 'ada@example.com',
      seats: 3,
      plan: 'team',
      startDate: '2027-01-01',
      endDate: '2027-02-01',
      terms: true,
    }))
    await expect.element(page.getByRole('dialog')).not.toBeInTheDocument()
  })

  it('shows zod errors next to their fields without calling the server', async () => {
    const { api } = await open()

    await submit().click()

    await vi.waitFor(() => expect(fieldMessages()).toContain('Enter a name.'))
    const name = page.getByLabelText('Name').element()
    expect(name.getAttribute('aria-invalid')).toBe('true')
    expect(description(name)).toBe('Enter a name.')
    expect(fieldMessages()).toContain('Accept the terms to continue.')
    expect(api.createProject).not.toHaveBeenCalled()
  })

  it('applies a cross-field rule to the end date', async () => {
    await open()
    await fill()
    await page.getByLabelText('End date').fill('2026-12-01')

    await submit().click()

    await vi.waitFor(() => expect(description(page.getByLabelText('End date').element()))
      .toBe('End the project after it starts.'))
  })

  it('shows a server field error next to the field', async () => {
    await open(() => Promise.reject(new ApiError('That name is taken.', 'name')))
    await fill({ name: 'Taken' })

    await submit().click()

    await vi.waitFor(() => expect(description(page.getByLabelText('Name').element())).toBe('That name is taken.'))
    await expect.element(page.getByRole('dialog', { name: 'New project' })).toBeInTheDocument()
  })

  it('keeps unsaved changes when Escape is pressed', async () => {
    await open()
    await page.getByLabelText('Name').fill('Apollo')

    await userEvent.keyboard('{Escape}')
    await sleep(100)

    await expect.element(page.getByRole('dialog', { name: 'New project' })).toBeInTheDocument()
    await expect.element(page.getByLabelText('Name')).toHaveValue('Apollo')
  })

  it('closes only the open Select list on Escape', async () => {
    await open()
    await plan().click()
    await expect.element(page.getByRole('option', { name: 'Team' })).toBeVisible()

    await userEvent.keyboard('{Escape}')

    await expect.element(page.getByRole('listbox')).not.toBeInTheDocument()
    await expect.element(page.getByRole('dialog', { name: 'New project' })).toBeInTheDocument()
  })

  it('locks the Select and the Checkbox during submission', async () => {
    let finish!: () => void
    const { api, dialog } = await open(() => new Promise<void>((resolve) => {
      finish = resolve
    }))
    await fill()

    await submit().click()

    // vee-validate validates asynchronously first, so the server call comes after the lock.
    await vi.waitFor(() => expect(api.createProject).toHaveBeenCalled())
    expect(dialog.querySelector('form')!.getAttribute('aria-busy')).toBe('true')
    expect(plan().element().closest('[inert]')).not.toBeNull()
    expect(terms().element().closest('[inert]')).not.toBeNull()
    finish()
  })

  it('starts clean after Discard and reopening', async () => {
    const { props, screen } = await open()
    await submit().click()
    await vi.waitFor(() => expect(fieldMessages()).toContain('Enter a name.'))
    await page.getByLabelText('Name').fill('Zed')

    await button('Discard').click()
    await expect.element(page.getByRole('dialog')).not.toBeInTheDocument()
    props.open = true
    await openedDialog()

    await expect.element(page.getByLabelText('Name')).toHaveValue('')
    expect(fieldMessages()).toEqual([])
    expect(notifications().textContent?.trim()).toBe('')
    expect(screen().isDirty).toBe(false)
    expect(screen().formDirty).toBe(false)
  })

  it('agrees with vee-validate that a Select change is unsaved', async () => {
    const { screen } = await open()

    await choosePlan('Team')

    await vi.waitFor(() => expect(screen().isDirty).toBe(true))
    expect(screen().formDirty).toBe(true)
  })

  // The container watches `form.values` (VV-14). With the DOM as the source, this passed only
  // because reka-ui's hidden <select> dispatches `change` when the plan changes (VV-08).
  it('reports a template applied from script as unsaved', async () => {
    const { screen } = await open()

    await button('Use the Team template').click()

    await vi.waitFor(() => expect(screen().isDirty).toBe(true))
    await expect.element(page.getByLabelText('Seats')).toHaveValue(5)
  })

  it('keeps every footer button inside the panel', async () => {
    const { dialog } = await open()
    const panel = dialog.getBoundingClientRect()

    const footer = dialog.querySelector('[data-fc-region="footer"]')!
    for (const footerButton of footer.querySelectorAll('button')) {
      const box = footerButton.getBoundingClientRect()
      expect(box.left, footerButton.textContent!).toBeGreaterThanOrEqual(panel.left)
      expect(box.right, footerButton.textContent!).toBeLessThanOrEqual(panel.right)
    }
  })

  it('has no axe violations after a failed submission', async () => {
    const { dialog } = await open()
    await submit().click()
    await vi.waitFor(() => expect(fieldMessages()).toContain('Enter a name.'))

    expect(await axeViolations(dialog)).toEqual([])
  })

  // Found because Escape closed the sheet and the ticked box was lost, so check that too. The
  // Checkbox has no `name`, as in shadcn's documented field: the value comes from `form.values`.
  it('reports a ticked terms checkbox as unsaved (VV-02)', async () => {
    const { screen, dialog, updateOpen } = await open()
    expect(terms().element().hasAttribute('name')).toBe(false)

    await terms().click()
    await expect.element(terms()).toHaveAttribute('data-state', 'checked')

    await vi.waitFor(() => expect(screen().isDirty).toBe(true), { timeout: 500 })

    expect(dialog.contains(document.activeElement)).toBe(true)
    await userEvent.keyboard('{Escape}')
    await sleep(100)

    // Still in the document while an exit transition runs, so check that it is not closing.
    expect(dialog.isConnected).toBe(true)
    expect(dialog.getAttribute('data-state')).toBe('open')
    expect(updateOpen).not.toHaveBeenCalled()
  })

  it('drops a message from the notifications once vee-validate clears it (VV-05)', async () => {
    await open()
    await submit().click()
    await vi.waitFor(() => expect(fieldMessages()).toContain('Enter a name.'))

    await page.getByLabelText('Name').fill('Apollo')
    await vi.waitFor(() => expect(fieldMessages()).not.toContain('Enter a name.'))

    expect(notifications().textContent).not.toContain('Name: Enter a name.')
  })

  // With browser validation on, the browser blocked the submission first, so `onSubmit`, and zod,
  // never ran. The screen turns it off; the summary below appears only once `onSubmit` has
  // returned the zod errors.
  it('lets zod report an invalid email (VV-06)', async () => {
    await open()
    await fill({ email: 'not-an-email' })

    await submit().click()

    await vi.waitFor(
      () => expect(notifications().textContent).toContain('Check the highlighted fields.'),
      { timeout: 500 },
    )
    expect(fieldMessages()).toContain('Enter a valid email address.')
  })

  it('agrees with vee-validate after a field is changed back (VV-07)', async () => {
    const { screen } = await open()

    await page.getByLabelText('Name').fill('Apollo')
    await page.getByLabelText('Name').fill('')
    await sleep(50)

    expect(screen().isDirty).toBe(false)
    expect(screen().formDirty).toBe(false)
  })

  // Found because Escape closed the sheet and the filled email was lost, so check that too.
  it('reports an email filled from script as unsaved (VV-08)', async () => {
    const { screen, dialog, updateOpen } = await open()

    await button('Use my account email').click()
    await expect.element(page.getByLabelText('Billing email')).toHaveValue('ada@example.com')

    await vi.waitFor(() => expect(screen().isDirty).toBe(true), { timeout: 500 })

    expect(dialog.contains(document.activeElement)).toBe(true)
    await userEvent.keyboard('{Escape}')
    await sleep(100)

    // Still in the document while an exit transition runs, so check that it is not closing.
    expect(dialog.isConnected).toBe(true)
    expect(dialog.getAttribute('data-state')).toBe('open')
    expect(updateOpen).not.toHaveBeenCalled()
  })

  it('discards vee-validate values on Start over (VV-09)', async () => {
    const { screen } = await open()
    await page.getByLabelText('Name').fill('Zed')

    await button('Start over').click()
    await sleep(300)

    await expect.element(page.getByLabelText('Name'), { timeout: 500 }).toHaveValue('')
    expect(screen().isDirty).toBe(false)
    expect(screen().formDirty).toBe(false)
  })

  it('discards vee-validate values when the form key changes (VV-09)', async () => {
    const { props, screen } = await open(undefined, 'project-1')
    await page.getByLabelText('Name').fill('Zed')
    await vi.waitFor(() => expect(screen().isDirty).toBe(true))

    // Name still has focus and an uncommitted edit, whose `change` event fires as it is removed.
    props.formKey = 'project-2'
    await sleep(300)

    await expect.element(page.getByLabelText('Name'), { timeout: 500 }).toHaveValue('')
    expect(screen().isDirty).toBe(false)
    expect(screen().formDirty).toBe(false)
  })

  it('shows a server field error under its field only, with a summary for screen readers', async () => {
    await open(() => Promise.reject(new ApiError('That name is taken.', 'name')))
    await fill({ name: 'Taken' })

    await submit().click()

    await vi.waitFor(() => expect(description(page.getByLabelText('Name').element())).toBe('That name is taken.'))
    expect(notifications().textContent).not.toContain('That name is taken.')
    expect(notifications().textContent?.trim()).toBe('Check the highlighted fields.')
    expect(notifications().querySelector('.sr-only')).not.toBeNull()
  })

  it('shows zod errors only under their fields, with a summary for screen readers (VV-04)', async () => {
    await open()

    await submit().click()

    await vi.waitFor(() => expect(fieldMessages()).toContain('Enter a name.'))
    const text = notifications().textContent!.trim()
    expect(text).toBe('Check the highlighted fields.')
    expect(notifications().querySelector('[role="alert"]')).toBeNull()
  })

  it('shows a global server message in the notifications', async () => {
    await open(() => Promise.reject(new ApiError('Projects are read-only today.')))
    await fill()

    await submit().click()

    await vi.waitFor(() => expect(page.getByRole('alert').element().textContent).toContain('Projects are read-only today.'))
    expect(fieldMessages().filter(Boolean)).toEqual([])
    await expect.element(page.getByRole('dialog', { name: 'New project' })).toBeInTheDocument()
  })
})
