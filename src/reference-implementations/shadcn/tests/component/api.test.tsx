import { flushSync } from 'react-dom'
import { describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { FormContainer, useFormContainerContext } from '../../registry/new-york-v4/ui/form-container/index.js'
import type { FormContainerSlotProps } from '../../registry/new-york-v4/ui/form-container/index.js'
import { expectMessage } from './console.js'
import {
  appendHost,
  button,
  closed,
  control,
  createTestRoot,
  dialog,
  flush,
  form,
  mount,
  opened,
  query,
  region,
  sleep,
  type,
} from './harness.js'

const SLOT_KEYS = [
  'descriptionId', 'formId', 'isDirty', 'isSubmitting', 'requestClose', 'resetDirtyBaseline', 'restart', 'retry',
  'submitResult', 'titleId',
]

const nameField = <input name="name" aria-label="Name" />

describe('the ref handle (§7)', () => {
  it('shows live state straight after a synchronous input event', async () => {
    const t = mount()
    await opened(t)
    const handle = t.api
    expect(handle).toMatchObject({
      isDirty: false, isSubmitting: false, submitResult: null, state: 'idle', effectivePosition: 'center',
    })
    type('name', 'x')
    expect(handle.isDirty).toBe(true)
    expect(t.api).toBe(handle)
    expect(handle.formId).toBe(form().id)
    expect(handle.titleId).toBe(query('h2').id)
  })

  it('stays readable after close and after unmount', async () => {
    const t = mount()
    await opened(t)
    const handle = t.api
    await t.rerender({ open: false })
    await closed(t)
    expect(handle.state).toBe('closed')
    expect(handle.isSubmitting).toBe(false)
    t.unmount()
    expect(handle.state).toBe('closed')
    expect(handle.formId).toMatch(/-form$/)
    expect(() => handle.resetDirtyBaseline()).not.toThrow()
  })

  it('requests closure, and refuses reasons the action does not accept', async () => {
    const t = mount({ applyOpenChange: false })
    await opened(t)
    t.api.requestClose('close-button')
    expect(t.events.openChange).toHaveBeenCalledWith(false, { reason: 'close-button' })
    t.api.requestClose('escape' as never)
    expect(t.events.openChange).toHaveBeenCalledOnce()
    expectMessage(/requestClose accepts/)
  })
})

describe('useFormContainerContext', () => {
  it('gives nested components the live state and the actions', async () => {
    function Nested() {
      const context = useFormContainerContext()
      return (
        <button type="button" onClick={() => context.requestClose('cancel')}>
          {context.isDirty ? 'Dirty' : 'Clean'}
        </button>
      )
    }
    const t = mount({ slots: { content: <>{nameField}<Nested /></> } })
    await opened(t)
    type('name', 'x')
    await flush()
    await userEvent.click(button('Dirty'))
    expect(t.events.openChange).toHaveBeenCalledWith(false, { reason: 'cancel' })
  })

  it('throws a helpful error outside a container', () => {
    function Orphan() {
      useFormContainerContext()
      return null
    }
    const errors: unknown[] = []
    const { root } = createTestRoot(appendHost(), { onUncaughtError: (error) => errors.push(error) })
    flushSync(() => root.render(<Orphan />))
    expect(String(errors[0])).toMatch(/inside <FormContainer>/)
  })
})

describe('retry (§6, §7)', () => {
  it.each(['center', 'inline'] as const)('submits again from the default button and keeps focus, %s', async (position) => {
    const t = mount({ props: { position, closeOnSuccess: false } })
    await opened(t)
    t.events.submit
      .mockReturnValueOnce({ status: 'error', errors: { global: ['Offline'] }, retryable: true })
      .mockReturnValue(new Promise(() => {}))
    const save = button('Save')
    await userEvent.click(save)
    await vi.waitFor(() => button('Try again'))
    expect(button('Try again').type).toBe('button')
    type('name', 'Grace')
    await userEvent.click(button('Try again'))
    await vi.waitFor(() => expect(t.api.isSubmitting).toBe(true))
    await flush()
    await sleep(20)
    expect(t.events.submit).toHaveBeenCalledTimes(2)
    const [data, details] = t.events.submit.mock.calls[1]!
    expect(data).toEqual({ name: 'Grace', email: '' })
    expect(details.submitter).toBe(save)
    // The inline wrapper takes focus; the form sits in the movable surface inside it.
    const container = position === 'center' ? dialog() : form().closest('[tabindex="-1"]')!
    expect(container.contains(document.activeElement)).toBe(true)
  })
})

describe('slots (§8.1, §11)', () => {
  it('passes state, ids and actions to every render prop and updates them', async () => {
    const seen: Record<string, FormContainerSlotProps> = {}
    const record = (name: string) => (slot: FormContainerSlotProps) => {
      seen[name] = slot
      return name === 'header'
        ? <h2 id={slot.titleId}>T</h2>
        : <span>{`${name}:${String(slot.isDirty)}`}</span>
    }
    const content = record('content')
    const t = mount({
      slots: {
        header: record('header'),
        content: (slot: FormContainerSlotProps) => <>{content(slot)}{nameField}</>,
        footer: record('footer'),
        notifications: record('notifications'),
      },
    })
    await opened(t)
    type('name', 'x')
    await flush()
    expect(Object.keys(seen).sort()).toEqual(['content', 'footer', 'header', 'notifications'])
    for (const [name, slot] of Object.entries(seen)) {
      expect(Object.keys(slot).sort(), name).toEqual(SLOT_KEYS)
      expect(slot).toMatchObject({ formId: t.api.formId, titleId: t.api.titleId, isDirty: true, isSubmitting: false })
    }
    expect(document.body.textContent).toContain('footer:true')
  })

  it('lets a slot reset the baseline', async () => {
    const t = mount({
      slots: {
        footer: ({ resetDirtyBaseline }) => <button type="button" onClick={resetDirtyBaseline}>Keep</button>,
      },
    })
    await opened(t)
    type('name', 'x')
    await userEvent.click(button('Keep'))
    await vi.waitFor(() => expect(t.api.isDirty).toBe(false))
  })

  it.each([
    ['a node', nameField],
    ['a function', () => nameField],
  ] as const)('accepts children as %s', async (_, content) => {
    const t = mount({ slots: { content } })
    await opened(t)
    expect(region('content').querySelector('[name="name"]')).not.toBeNull()
  })

  it('re-runs render props when the consumer re-renders', async () => {
    let greeting = 'one'
    const t = mount({
      slots: {
        content: () => <p id="content-text">{greeting}</p>,
        footer: () => <p id="footer-text">{greeting}</p>,
      },
    })
    await opened(t)
    greeting = 'two'
    await t.rerender()
    expect(query('#content-text').textContent).toBe('two')
    expect(query('#footer-text').textContent).toBe('two')
  })

  it('renders nothing for a supplied slot that returns null, and the default for an absent one', async () => {
    const t = mount({ slots: { footer: () => null } })
    await opened(t)
    expect(region('footer').childElementCount).toBe(0)
    expect(region('header').querySelector('h2')).not.toBeNull()
  })

  it('warns when there is no content', async () => {
    const t = mount({ slots: { content: undefined } })
    await vi.waitFor(() => expect(t.api.state).toBe('idle'))
    await flush()
    expectMessage(/needs a content slot/)
  })
})

describe('container element', () => {
  it.each(['center', 'inline'] as const)('applies extra attributes and classes to the %s container', async (position) => {
    const t = mount({ props: { position, className: 'my-container', 'data-testid': 'fc' } })
    await opened(t)
    const element = query('[data-testid="fc"]')
    expect(element.classList.contains('my-container')).toBe(true)
    expect(element.contains(form())).toBe(true)
    if (position === 'center') expect(element.getAttribute('role')).toBe('dialog')
    else expect(element.getAttribute('tabindex')).toBe('-1')
  })
})

describe('native submission (§8)', () => {
  it('is cancelled and ignores the submission of a container portalled from the content', async () => {
    const inner = vi.fn()
    const t = mount({
      props: { position: 'inline' },
      slots: {
        content: (
          <>
            {nameField}
            <FormContainer position="center" open onOpenChange={() => {}} onSubmit={inner} title="Inner">
              <input name="inner" aria-label="Inner" />
            </FormContainer>
          </>
        ),
      },
    })
    await vi.waitFor(() => expect(dialog().contains(document.activeElement)).toBe(true))
    await sleep(20)
    control('inner').focus()
    await userEvent.keyboard('{Enter}')
    await vi.waitFor(() => expect(inner).toHaveBeenCalledOnce())
    expect(t.events.submit).not.toHaveBeenCalled()
    expect(location.href).not.toContain('inner=')
  })
})
