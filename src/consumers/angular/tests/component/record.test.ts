import { describe, expect, it, vi } from 'vitest'
import { page } from 'vitest/browser'
import type { Api, RecordData } from '@/lib/fakeApi'
import { RecordEditor } from '@/screens/record-editor'
import { axeViolations, mountScreen, sleep, stubApi } from './harness.js'

const button = (name: string) => page.getByRole('button', { name, exact: true })
const city = () => page.getByRole('textbox', { name: 'City' })
const unsaved = () => page.getByText('Unsaved changes', { exact: true })

/** Answers like a server: after the container has opened and captured its first baseline. */
const slowLoad = async (): Promise<RecordData> => {
  await sleep(50)
  return { city: 'London', notes: 'Head office' }
}

async function render(overrides: Partial<Api> = {}, confirmed = true) {
  const api = stubApi({ loadRecord: vi.fn(slowLoad), ...overrides })
  const confirm = vi.fn(() => confirmed)
  const onCloseRequest = vi.fn()
  const screen = await mountScreen(RecordEditor, { open: true, recordId: '1', api, confirm }, { onCloseRequest })
  return { ...screen, api, confirm, onCloseRequest }
}

/** Renders the editor and waits for the loaded values. */
async function loaded(overrides: Partial<Api> = {}, confirmed = true) {
  const editor = await render(overrides, confirmed)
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
    const { api, onCloseRequest } = await loaded()
    await city().fill('Paris')

    await button('Save').click()

    await vi.waitFor(() =>
      expect(api.saveRecord).toHaveBeenCalledWith('1', { city: 'Paris', notes: 'Head office' }))
    await expect.element(unsaved()).not.toBeInTheDocument()
    await expect.element(city()).toHaveValue('Paris')
    expect(onCloseRequest).not.toHaveBeenCalled()
  })

  it('starts from the server values on every opening, not the draft', async () => {
    const { props } = await loaded()
    await city().fill('Paris')
    await button('Cancel').click()
    await expect.element(page.getByRole('form')).not.toBeInTheDocument()

    props['open'] = true

    await expect.element(city()).toHaveValue('London')
    await expect.element(unsaved()).not.toBeInTheDocument()
  })

  it('asks before discarding and stays open when declined', async () => {
    const { confirm, onCloseRequest } = await loaded({}, false)
    await city().fill('Paris')

    await button('Cancel').click()

    expect(confirm).toHaveBeenCalledExactlyOnceWith('Discard unsaved changes?')
    await expect.element(city()).toHaveValue('Paris')
    expect(onCloseRequest).not.toHaveBeenCalled()
  })

  it('closes without asking when nothing changed', async () => {
    const { confirm, onCloseRequest } = await loaded()

    await button('Cancel').click()

    await expect.element(page.getByRole('form')).not.toBeInTheDocument()
    expect(onCloseRequest).toHaveBeenCalledExactlyOnceWith({ reason: 'cancel' })
    expect(confirm).not.toHaveBeenCalled()
  })

  it('does not save over the record while it is still loading', async () => {
    const { api } = await render({ loadRecord: () => new Promise(() => {}) })
    await expect.element(page.getByText('Loading…')).toBeVisible()

    await button('Save').click()

    await expect.element(page.getByText('The record has not loaded, so it cannot be saved.')).toBeVisible()
    expect(api.saveRecord).not.toHaveBeenCalled()
  })

  it('says so when the record cannot be loaded', async () => {
    await render({ loadRecord: () => Promise.reject(new TypeError('x')) })

    await expect.element(page.getByText('Could not load the record. Close the editor and try again.')).toBeVisible()
    await expect.element(page.getByText('Loading…')).not.toBeInTheDocument()
  })

  it('ignores the answer to an earlier opening', async () => {
    const first = deferred()
    const second = deferred()
    const loadRecord = vi.fn().mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
    const { props } = await render({ loadRecord })
    props['open'] = false
    await sleep(20)
    props['open'] = true

    second.resolve({ city: 'Rome', notes: '' })
    await expect.element(city()).toHaveValue('Rome')
    first.resolve({ city: 'Oslo', notes: '' })
    await sleep(20)

    await expect.element(city()).toHaveValue('Rome')
  })

  it('has no axe violations', async () => {
    const { host } = await loaded()
    expect(await axeViolations(host)).toEqual([])
  })
})
