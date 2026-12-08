import { Checkbox, Select } from 'radix-ui'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { useFormContainerContext } from '../../registry/new-york-v4/ui/form-container/index.js'
import { button, control, dialog, flush, form, mount, opened, query, sleep } from './harness.js'

function Controlled({ accept = () => true }: { accept?: (value: string) => boolean }) {
  const [value, setValue] = useState('Ada')
  return (
    <>
      <input
        name="name"
        aria-label="Name"
        value={value}
        onChange={(event) => {
          if (accept(event.target.value)) setValue(event.target.value)
        }}
      />
      <output>{value}</output>
    </>
  )
}

describe('controlled fields', () => {
  it('tracks dirtiness while the consumer re-renders the value', async () => {
    const t = mount({ slots: { content: <Controlled /> } })
    await opened(t)
    await userEvent.fill(control('name'), 'Grace')
    expect(query('output').textContent).toBe('Grace')
    expect(t.api.isDirty).toBe(true)
    await t.rerender({ title: 'Renamed' })
    expect(control('name').value).toBe('Grace')
    await userEvent.fill(control('name'), 'Ada')
    expect(t.api.isDirty).toBe(false)
  })

  // Becoming dirty re-renders this field. A render between the browser's edit and React's
  // `onChange` would write the old value back.
  it('keeps a typed edit in a field that re-renders with the container state', async () => {
    function Reading() {
      const { isDirty } = useFormContainerContext()
      const [value, setValue] = useState('Ada')
      return (
        <input name="name" aria-label={`Name ${String(isDirty)}`} value={value} onChange={(e) => setValue(e.target.value)} />
      )
    }
    const t = mount({ slots: { content: <Reading /> } })
    await opened(t)
    control('name').focus()
    await userEvent.keyboard('{End}!')
    await flush()
    expect(control('name').value).toBe('Ada!')
    expect(control('name').getAttribute('aria-label')).toBe('Name true')
  })

  it('is not dirty after an edit the consumer rejects', async () => {
    const t = mount({ slots: { content: <Controlled accept={(value) => !value.includes('x')} /> } })
    await opened(t)
    control('name').focus()
    await userEvent.keyboard('{End}x')
    await flush()
    expect(control('name').value).toBe('Ada')
    expect(t.api.isDirty).toBe(false)
  })

  it('takes values set from state as the baseline when asked after the change', async () => {
    function Loader() {
      const { resetDirtyBaseline } = useFormContainerContext()
      const [value, setValue] = useState('')
      return (
        <>
          <input name="name" aria-label="Name" value={value} onChange={(event) => setValue(event.target.value)} />
          <button
            type="button"
            onClick={() => {
              setValue('Loaded')
              resetDirtyBaseline()
            }}
          >
            Load
          </button>
        </>
      )
    }
    const t = mount({ slots: { content: <Loader /> } })
    await opened(t)
    await userEvent.click(button('Load'))
    await sleep(20)
    await userEvent.fill(control('name'), 'Other')
    expect(t.api.isDirty).toBe(true)
    await userEvent.fill(control('name'), 'Loaded')
    expect(t.api.isDirty).toBe(false)
  })

  it('takes state set during a successful submission as the new baseline', async () => {
    function Saved() {
      const [value, setValue] = useState('Ada')
      return (
        <>
          <input name="name" aria-label="Name" value={value} onChange={(event) => setValue(event.target.value)} />
          <button type="button" onClick={() => setValue('')}>Clear</button>
        </>
      )
    }
    const t = mount({ props: { closeOnSuccess: false }, slots: { content: <Saved /> } })
    await opened(t)
    t.events.submit.mockImplementation(async () => {
      await sleep(10)
      button('Clear').click()
    })
    await userEvent.fill(control('name'), 'Grace')
    await userEvent.click(button('Save'))
    await vi.waitFor(() => expect(t.api.submitResult).toEqual({ status: 'success' }))
    await vi.waitFor(() => expect(t.api.isDirty).toBe(false))
    await userEvent.fill(control('name'), 'x')
    await userEvent.fill(control('name'), '')
    expect(t.api.isDirty).toBe(false)
  })

  it('tracks a Radix checkbox, whose hidden input reports only a click', async () => {
    const t = mount({
      slots: {
        content: <Checkbox.Root name="agree" aria-label="Agree" className="size-4 border" />,
      },
    })
    await opened(t)
    const box = query('[role="checkbox"]')
    await userEvent.click(box)
    await vi.waitFor(() => expect(t.api.isDirty).toBe(true))
    await userEvent.click(box)
    await vi.waitFor(() => expect(t.api.isDirty).toBe(false))
  })
})

// Radix Select fills its hidden native select over several renders after the content appears.
describe('values that appear a few renders after opening', () => {
  const select = (
    <Select.Root name="theme" defaultValue="light">
      <Select.Trigger aria-label="Theme"><Select.Value /></Select.Trigger>
      <Select.Portal>
        <Select.Content>
          <Select.Viewport>
            <Select.Item value="light"><Select.ItemText>Light</Select.ItemText></Select.Item>
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  )

  it.each(['center', 'inline'] as const)('are part of the %s baseline', async (position) => {
    const t = mount({ props: { position }, slots: { content: select } })
    await opened(t)
    await sleep(30)
    expect(new FormData(form()).get('theme')).toBe('light')
    form().dispatchEvent(new Event('input', { bubbles: true }))
    expect(t.api.isDirty).toBe(false)

    await t.rerender({ open: false })
    await vi.waitFor(() => expect(t.api.state).toBe('closed'))
    await t.rerender({ open: true })
    await opened(t)
    await sleep(30)
    form().dispatchEvent(new Event('input', { bubbles: true }))
    expect(t.api.isDirty).toBe(false)
  })
})

describe('React autoFocus', () => {
  it('keeps focus on the autoFocus field when opening', async () => {
    const t = mount({
      props: { open: false },
      slots: { content: <><input name="first" aria-label="First" /><input name="second" aria-label="Second" autoFocus /></> },
    })
    t.opener.focus()
    await t.rerender({ open: true })
    await opened(t)
    await sleep(30)
    expect(dialog().contains(document.activeElement)).toBe(true)
    expect(document.activeElement).toBe(control('second'))
    await t.rerender({ open: false })
    await vi.waitFor(() => expect(document.activeElement).toBe(t.opener))
  })

  it('honours autoFocus in an inline container', async () => {
    const t = mount({
      props: { position: 'inline', open: false },
      slots: { content: <input name="name" aria-label="Name" autoFocus /> },
    })
    t.opener.focus()
    await t.rerender({ open: true })
    await vi.waitFor(() => expect(document.activeElement).toBe(control('name')))
  })
})
