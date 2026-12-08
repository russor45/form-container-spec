import { describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { createApp, defineComponent, h, nextTick, ref } from 'vue'
import { FormContainer, useFormContainerContext } from '../../registry/new-york-v4/ui/form-container/index.js'
import type { FormContainerSlotProps } from '../../registry/new-york-v4/ui/form-container/index.js'
import { expectMessage } from './console.js'
import { button, closed, mount, opened, query, type, unmountAll } from './harness.js'

const SLOT_KEYS = [
  'descriptionId', 'formId', 'isDirty', 'isSubmitting', 'notifyValueChange', 'requestClose', 'resetDirtyBaseline', 'restart', 'retry',
  'submitResult', 'titleId',
]

describe('§11 slot data and §7 state exposure', () => {
  it('provides state, ids and actions to every slot', async () => {
    const seen: Record<string, FormContainerSlotProps> = {}
    const record = (name: string) => (props: FormContainerSlotProps) => {
      seen[name] = props
      return name === 'header'
        ? h('h2', { id: props.titleId }, 'T')
        : h('span', `${name}:${String(props.isDirty)}:${String(props.isSubmitting)}`)
    }
    const t = mount({
      slots: {
        header: record('header'),
        content: (props) => [record('content')(props), h('input', { name: 'name', 'aria-label': 'Name' })],
        footer: record('footer'),
        notifications: record('notifications'),
      },
    })
    await opened(t)
    type('name', 'x')
    await nextTick()
    expect(Object.keys(seen).sort()).toEqual(['content', 'footer', 'header', 'notifications'])
    for (const [name, props] of Object.entries(seen)) {
      expect(Object.keys(props).sort(), name).toEqual(SLOT_KEYS)
      expect(props).toMatchObject({ formId: t.api.formId, titleId: t.api.titleId, isDirty: true, isSubmitting: false })
    }
    expect(document.body.textContent).toContain('footer:true:false')
  })

  it('lets slots reset the baseline', async () => {
    const t = mount({
      slots: {
        footer: ({ resetDirtyBaseline }) => h('button', { type: 'button', onClick: resetDirtyBaseline }, 'Keep'),
      },
    })
    await opened(t)
    type('name', 'x')
    await userEvent.click(button('Keep'))
    await vi.waitFor(() => expect(t.api.isDirty).toBe(false))
  })

  it('exposes state and actions on the component instance', async () => {
    const t = mount({ props: { closeOnSuccess: false }, applyOpenChange: false })
    await opened(t)
    expect(t.api).toMatchObject({
      isDirty: false, isSubmitting: false, submitResult: null, state: 'idle', effectivePosition: 'center',
    })
    t.api.requestClose('close-button')
    expect(t.events.openChange).toHaveBeenCalledWith(false, { reason: 'close-button' })
    t.api.requestClose('escape' as never)
    expect(t.events.openChange).toHaveBeenCalledOnce()
    expectMessage(/requestClose accepts/)
  })

  it('injects the context into nested components', async () => {
    const Nested = defineComponent(() => {
      const context = useFormContainerContext()
      return () => h('button', { type: 'button', onClick: () => context.requestClose('cancel') },
        context.isDirty ? 'Dirty' : 'Clean')
    })
    const t = mount({ slots: { content: () => [h('input', { name: 'name', 'aria-label': 'Name' }), h(Nested)] } })
    await opened(t)
    type('name', 'x')
    await nextTick()
    await userEvent.click(button('Dirty'))
    expect(t.events.openChange).toHaveBeenCalledWith(false, { reason: 'cancel' })
  })

  it('throws a helpful error for context used outside a container', () => {
    const Orphan = defineComponent(() => {
      useFormContainerContext()
      return () => null
    })
    const app = createApp(Orphan)
    app.config.warnHandler = () => {}
    expect(() => app.mount(document.createElement('div'))).toThrow(/inside <FormContainer>/)
  })

  it('works with v-model:open and never emits true', async () => {
    const isOpen = ref(true)
    const emitted: boolean[] = []
    const host = document.createElement('div')
    document.body.append(host)
    const app = createApp(() => h(FormContainer, {
      position: 'inline',
      open: isOpen.value,
      onSubmit: () => {},
      'onUpdate:open': (value: boolean) => {
        emitted.push(value)
        isOpen.value = value
      },
    }, { content: () => h('input', { name: 'name', 'aria-label': 'Name' }) }))
    app.mount(host)
    await userEvent.click(button('Cancel'))
    await vi.waitFor(() => expect(host.querySelector('form')).toBeNull())
    isOpen.value = true
    await nextTick()
    expect(query('form')).toBeTruthy()
    await userEvent.click(button('Save'))
    await vi.waitFor(() => expect(emitted).toEqual([false, false]))
    app.unmount()
    await unmountAll()
  })

  it('keeps the exposed state readable after closing', async () => {
    const t = mount()
    await opened(t)
    t.props.open = false
    await closed(t)
    expect(t.api.state).toBe('closed')
    expect(t.api.isSubmitting).toBe(false)
  })

  it('passes extra attributes to the container element', async () => {
    const t = mount({ props: { class: 'my-container', 'data-testid': 'fc' } as never })
    await opened(t)
    const element = query('[data-testid="fc"]')
    expect(element.getAttribute('role')).toBe('dialog')
    expect(element.classList.contains('my-container')).toBe(true)
  })
})
