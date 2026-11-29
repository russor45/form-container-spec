import { describe, expect, it, vi } from 'vitest'
import { page } from 'vitest/browser'
import type { Api, RecordData } from '@/lib/fakeApi'
import { RecordEditor } from '@/screens/RecordEditor'
import { axeViolations, mountScreen, sleep, stubApi } from './harness'

const button = (name: string) => page.getByRole('button', { name, exact: true })
const city = () => page.getByRole('textbox', { name: 'City' })
const unsaved = () => page.getByText('Unsaved changes', { exact: true })

/** Answers like a server: after the container has opened and captured its first baseline. */
const slowLoad = async (): Promise<RecordData> => {
  await sleep(50)
  return { city: 'London', notes: 'Head office' }
}

function render(overrides: Partial<Api> = {}, confirmed = true) {
  const api = stubApi({ loadRecord: vi.fn(slowLoad), ...overrides })
  const confirm = vi.fn(() => confirmed)
  const onOpenChange = vi.fn()
  const screen = mountScreen(RecordEditor, { open: true, recordId: '1', api, confirm, onOpenChange })
  return { ...screen, api, confirm, onOpenChange }
}

/** Renders the editor and waits for the loaded values. */
async function loaded(overrides: Partial<Api> = {}, confirmed = true) {
  const editor = render(overrides, confirmed)
  await expect.element(city()).toHaveValue('London')
  await sleep(20)
  return editor
}

function deferred() {
  let resolve!: (record: RecordData) => void
  const promise = new Promise<RecordData>((res) => {
    resolve = res
  })
  return { promise, resolve }
}

describe('record editor', () => {
  it('is a form landmark named Edit record', async () => {
    await loaded()
    await expect.element(page.getByRole('form', { name: 'Edit record' })).toBeInTheDocument()
  })

  it('is clean once the loaded values are in place', async () => {
    const { api } = await loaded()

    expect(api.loadRecord).toHaveBeenCalledWith('1')
    await expect.element(page.getByRole('textbox', { name: 'Notes' })).toHaveValue('Head office')
    await expect.element(unsaved()).not.toBeInTheDocument()
  })

  it('reports unsaved changes after an edit', async () => {
    await loaded()

    await city().fill('Paris')

    await expect.element(unsaved()).toBeVisible()
  })

  // Fails without `resetDirtyBaseline()`: the baseline would not hold the loaded values.
  it('is clean again once an edit is changed back to the loaded value', async () => {
    await loaded()
    await city().fill('Paris')
    await expect.element(unsaved()).toBeVisible()

    await city().fill('London')

    await expect.element(unsaved()).not.toBeInTheDocument()
  })

  it('saves the edits, stays open and is clean again', async () => {
    const { api, onOpenChange } = await loaded()
    await city().fill('Paris')

    await button('Save').click()

    await vi.waitFor(() =>
      expect(api.saveRecord).toHaveBeenCalledWith('1', { city: 'Paris', notes: 'Head office' }))
    await expect.element(unsaved()).not.toBeInTheDocument()
    await expect.element(city()).toHaveValue('Paris')
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('starts from the server values on every opening, not the draft', async () => {
    const { set } = await loaded()
    await city().fill('Paris')
    await button('Cancel').click()
    await expect.element(page.getByRole('form')).not.toBeInTheDocument()

    set({ open: true })

    await expect.element(city()).toHaveValue('London')
    await expect.element(unsaved()).not.toBeInTheDocument()
  })

  it('asks before discarding and stays open when declined', async () => {
    const { confirm, onOpenChange } = await loaded({}, false)
    await city().fill('Paris')

    await button('Cancel').click()

    expect(confirm).toHaveBeenCalledExactlyOnceWith('Discard unsaved changes?')
    await expect.element(city()).toHaveValue('Paris')
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('closes without asking when nothing changed', async () => {
    const { confirm, onOpenChange } = await loaded()

    await button('Cancel').click()

    await expect.element(page.getByRole('form')).not.toBeInTheDocument()
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false, { reason: 'cancel' })
    expect(confirm).not.toHaveBeenCalled()
  })

  it('does not save over the record while it is still loading', async () => {
    const { api } = render({ loadRecord: () => new Promise(() => {}) })
    await expect.element(page.getByText('Loading…')).toBeVisible()

    await button('Save').click()

    await expect.element(page.getByText('The record has not loaded, so it cannot be saved.')).toBeVisible()
    expect(api.saveRecord).not.toHaveBeenCalled()
  })

  it('says so when the record cannot be loaded', async () => {
    render({ loadRecord: () => Promise.reject(new TypeError('x')) })

    await expect.element(page.getByText('Could not load the record. Close the editor and try again.')).toBeVisible()
    await expect.element(page.getByText('Loading…')).not.toBeInTheDocument()
  })

  it('ignores the answer to an earlier opening', async () => {
    // StrictMode starts every load twice, so the loads are collected rather than counted.
    const loads: ReturnType<typeof deferred>[] = []
    const loadRecord = () => {
      const load = deferred()
      loads.push(load)
      return load.promise
    }
    const { set } = render({ loadRecord })
    set({ open: false })
    await sleep(20)
    const earlier = loads.splice(0)
    set({ open: true })
    await sleep(20)

    loads.at(-1)!.resolve({ city: 'Rome', notes: '' })
    await expect.element(city()).toHaveValue('Rome')
    for (const load of earlier) load.resolve({ city: 'Oslo', notes: '' })
    await sleep(20)

    await expect.element(city()).toHaveValue('Rome')
  })

  it('has no axe violations', async () => {
    const { host } = await loaded()
    expect(await axeViolations(host)).toEqual([])
  })
})
