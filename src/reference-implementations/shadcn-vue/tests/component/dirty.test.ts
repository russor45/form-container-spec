import { describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { createApp, h, nextTick, ref } from 'vue'
import DirtyInactivityTemplate from './fixtures/DirtyInactivityTemplate.vue'
import { button, control, field, form, mount, opened, sleep, type, type Harness } from './harness.js'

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

  it('calls a @dirty-inactivity listener bound in a template', async () => {
    const onInactive = vi.fn()
    const host = document.createElement('div')
    document.body.append(host)
    const app = createApp(DirtyInactivityTemplate, { onInactive })
    app.mount(host)
    try {
      await vi.waitFor(() => expect(document.activeElement).toBe(control('name')))
      type('name', 'Grace')
      await vi.waitFor(() => expect(onInactive).toHaveBeenCalledOnce())
    } finally {
      app.unmount()
    }
  })

  it('runs the inactivity timer only while there is a dirtyInactivity listener', async () => {
    const listener = vi.fn()
    const t = mount({ props: { dirtyInactivityMs: 100, onDirtyInactivity: listener } })
    await opened(t)
    type('name', 'Grace')
    t.props.onDirtyInactivity = undefined
    await nextTick()
    t.props.onDirtyInactivity = listener
    await sleep(300)
    expect(listener, 'removing the listener stopped the timer').not.toHaveBeenCalled()
    type('name', 'Linus')
    await vi.waitFor(() => expect(listener).toHaveBeenCalledOnce())
  })

  it('does not report dirty for values changed by script until an event is observed', async () => {
    const t = mount()
    await opened(t)
    control('name').value = 'x'
    await nextTick()
    expect(t.api.isDirty).toBe(false)
  })

  // A focused field with an uncommitted edit fires `change` as a restart removes it. With
  // vee-validate, that event wrote the old value back (consumer VEE-VALIDATE-FINDINGS.md, VV-13).
  // Here it checks the container's own dirty tracking, with no form library.
  describe.each([
    ['a formKey change', (t: Harness) => { t.props.formKey = 'record-2' }],
    ['restart()', (t: Harness) => t.api.restart()],
  ])('after %s, with a focused field that has an uncommitted edit', (_, restart) => {
    it('is clean, reports nothing dirty and shows the initial value', async () => {
      const changed = vi.fn()
      const t = mount({
        props: { formKey: 'record-1', debounceMs: 50 },
        slots: { content: () => field('Name', 'name', { defaultValue: 'Ada', onChange: changed }) },
      })
      await opened(t)
      const input = control('name')
      await userEvent.fill(input, 'Grace')
      expect(document.activeElement).toBe(input)
      expect(changed).not.toHaveBeenCalled()
      await vi.waitFor(() => expect(t.events.dirtyChange).toHaveBeenLastCalledWith(true))
      t.events.dirtyChange.mockClear()

      restart(t)
      await vi.waitFor(() => expect(t.api.state).toBe('idle'))
      await sleep(200)

      // The removed field fired its pending `change`, so the case below is the one that matters.
      expect(changed).toHaveBeenCalledTimes(1)
      expect(control('name')).not.toBe(input)
      expect(control('name').value).toBe('Ada')
      expect(t.api.isDirty).toBe(false)
      expect(t.events.dirtyChange).not.toHaveBeenCalledWith(true)
    })
  })
})
