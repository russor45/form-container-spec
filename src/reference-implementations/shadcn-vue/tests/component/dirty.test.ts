import { describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { h, nextTick, ref } from 'vue'
import { button, control, field, form, mount, opened, sleep, type } from './harness.js'

describe('§8 dirty tracking', () => {
  it('updates isDirty synchronously on input and back on revert', async () => {
    const t = mount()
    await opened(t)
    expect(t.api.isDirty).toBe(false)
    type('name', 'Grace')
    expect(t.api.isDirty).toBe(true)
    type('name', 'Ada')
    expect(t.api.isDirty).toBe(false)
  })

  it('follows real typing and a change event', async () => {
    const t = mount({ slots: { content: () => [field('Name', 'name'), field('Agree', 'agree', { type: 'checkbox' })] } })
    await opened(t)
    await userEvent.click(control('agree'))
    expect(t.api.isDirty).toBe(true)
    await userEvent.click(control('agree'))
    expect(t.api.isDirty).toBe(false)
    await userEvent.fill(control('name'), 'x')
    expect(t.api.isDirty).toBe(true)
  })

  it('sees events that consumer handlers stop from propagating', async () => {
    const t = mount({
      slots: { content: () => field('Name', 'name', { onInput: (event: Event) => event.stopPropagation() }) },
    })
    await opened(t)
    type('name', 'x')
    expect(t.api.isDirty).toBe(true)
  })

  it('ignores events outside its own form', async () => {
    const t = mount({ props: { position: 'inline' } })
    await opened(t)
    control('name').value = 'scripted'
    t.opener.dispatchEvent(new Event('input', { bubbles: true }))
    expect(t.api.isDirty).toBe(false)
    control('name').dispatchEvent(new Event('input', { bubbles: true }))
    expect(t.api.isDirty).toBe(true)
  })

  it('updates after a reset has been applied', async () => {
    const t = mount({
      slots: {
        content: () => field('Name', 'name', { defaultValue: 'Ada' }),
        footer: () => h('button', { type: 'reset' }, 'Reset'),
      },
    })
    await opened(t)
    type('name', 'Grace')
    await userEvent.click(button('Reset'))
    await vi.waitFor(() => expect(t.api.isDirty).toBe(false))
    expect(control('name').value).toBe('Ada')
  })

  it('stays dirty when a reset is cancelled', async () => {
    const t = mount({
      slots: { content: () => h('div', { onReset: () => {} }, [field('Name', 'name')]) },
    })
    await opened(t)
    form().addEventListener('reset', (event) => event.preventDefault())
    type('name', 'Grace')
    form().reset()
    await sleep(20)
    expect(t.api.isDirty).toBe(true)
  })

  it('debounces onDirtyChange without delaying isDirty', async () => {
    const t = mount({ props: { debounceMs: 80 } })
    await opened(t)
    type('name', 'G')
    type('name', 'Gr')
    expect(t.api.isDirty).toBe(true)
    expect(t.events.dirtyChange).not.toHaveBeenCalled()
    await vi.waitFor(() => expect(t.events.dirtyChange.mock.calls).toEqual([[true]]))
  })

  it('defaults to a 300ms debounce', async () => {
    const t = mount()
    await opened(t)
    type('name', 'G')
    await sleep(200)
    expect(t.events.dirtyChange).not.toHaveBeenCalled()
    await vi.waitFor(() => expect(t.events.dirtyChange).toHaveBeenCalledWith(true))
  })

  it('captures the baseline after content that sets values on mount has rendered', async () => {
    const value = ref('')
    const t = mount({
      slots: {
        content: () => h('input', {
          name: 'late',
          'aria-label': 'Late',
          value: value.value,
          onVnodeMounted: () => { value.value = 'loaded on mount' },
        }),
      },
    })
    await opened(t)
    await sleep(20)
    type('late', 'loaded on mount')
    expect(t.api.isDirty).toBe(false)
  })

  it('resetDirtyBaseline includes values set just before the call', async () => {
    const value = ref('')
    const t = mount({ slots: { content: () => field('Name', 'name', { value: value.value }) }, props: { debounceMs: 10 } })
    await opened(t)
    type('name', 'typed')
    value.value = 'typed'
    await vi.waitFor(() => expect(t.events.dirtyChange).toHaveBeenCalledWith(true))

    value.value = 'Loaded from server'
    t.api.resetDirtyBaseline()
    await vi.waitFor(() => expect(t.api.isDirty).toBe(false))
    expect(t.events.dirtyChange).toHaveBeenLastCalledWith(false)
    type('name', 'Loaded from server')
    expect(t.api.isDirty).toBe(false)
  })

  it('discards DOM-held values between openings and re-applies consumer state', async () => {
    const held = ref('consumer draft')
    const t = mount({
      slots: {
        content: () => [
          field('Name', 'name', { defaultValue: 'Ada' }),
          field('Draft', 'draft', { value: held.value }),
        ],
      },
    })
    await opened(t)
    type('name', 'Grace')
    t.props.open = false
    await vi.waitFor(() => expect(t.api.state).toBe('closed'))
    t.props.open = true
    await opened(t)
    expect(control('name').value).toBe('Ada')
    expect(control('draft').value).toBe('consumer draft')
    expect(t.api.isDirty).toBe(false)
  })

  it('does not report dirty for values changed by script until an event is observed', async () => {
    const t = mount()
    await opened(t)
    control('name').value = 'x'
    await nextTick()
    expect(t.api.isDirty).toBe(false)
  })
})
