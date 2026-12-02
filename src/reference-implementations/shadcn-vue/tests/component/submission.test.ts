import { describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { h, nextTick } from 'vue'
import { button, control, deferred, dialog, field, form, mount, opened, query, region, sleep, type, type Harness } from './harness.js'

/** Records whether each submit event had its default action cancelled. */
function watchSubmits(): boolean[] {
  const prevented: boolean[] = []
  document.addEventListener('submit', function listener(event) {
    if (!form().isConnected) return
    prevented.push(event.defaultPrevented)
    // Never let a failing test navigate the test page away.
    event.preventDefault()
  })
  return prevented
}

const pending = (t: Harness) => {
  const gate = deferred<unknown>()
  t.events.submit.mockReturnValue(gate.promise)
  return gate
}

describe('§8 native submission', () => {
  it.each([
    ['the submit button', () => userEvent.click(button('Save'))],
    ['the Enter key', async () => {
      control('name').focus()
      await userEvent.keyboard('{Enter}')
    }],
    ['requestSubmit()', async () => form().requestSubmit()],
  ])('submits once from %s and cancels the native submission', async (_, act) => {
    const t = mount({ props: { closeOnSuccess: false } })
    await opened(t)
    const prevented = watchSubmits()
    await act()
    expect(t.events.submit).toHaveBeenCalledOnce()
    expect(prevented).toEqual([true])
  })

  it('cancels and ignores submits while submitting, confirming and closing', async () => {
    const t = mount({ props: { onCloseStart: () => new Promise<boolean>(() => {}) } })
    await opened(t)
    const prevented = watchSubmits()

    const gate = pending(t)
    form().requestSubmit()
    form().requestSubmit()
    gate.resolve({ status: 'blocked', reason: 'no' })
    await vi.waitFor(() => expect(t.api.state).toBe('idle'))

    t.api.requestClose('cancel')
    form().requestSubmit()

    t.props.open = false
    await nextTick()
    form().requestSubmit()

    expect(prevented).toEqual([true, true, true, true])
    expect(t.events.submit).toHaveBeenCalledOnce()
  })

  it('submits from an outsideForm footer through form=formId', async () => {
    const t = mount({ props: { footerPlacement: 'outsideForm' } })
    await opened(t)
    await userEvent.click(button('Save'))
    expect(t.events.submit).toHaveBeenCalledWith({ name: 'Ada', email: '' }, { submitter: button('Save') })
  })

  it('leaves native constraint validation in charge', async () => {
    const t = mount({ slots: { content: () => field('Email', 'email', { required: true }) } })
    await opened(t)
    await userEvent.click(button('Save'))
    expect(form().noValidate).toBe(false)
    expect(t.events.submit).not.toHaveBeenCalled()
  })
})

describe('§6 submit data', () => {
  const checkbox = (name: string, value: string, checked: boolean) =>
    h('label', [value, h('input', { type: 'checkbox', name, value, checked })])

  it('shapes data by the number of entries per name, without button values', async () => {
    const t = mount({
      slots: {
        content: () => [
          checkbox('one', 'a', true),
          checkbox('one', 'b', false),
          checkbox('many', 'a', true),
          checkbox('many', 'b', true),
          checkbox('none', 'a', false),
          h('label', ['Pick', h('select', { name: 'pick', multiple: true }, [
            h('option', { selected: true }, 'x'),
            h('option', { selected: true }, 'y'),
          ])]),
          h('label', ['Disabled', h('input', { name: 'off', disabled: true })]),
        ],
        footer: () => h('button', { type: 'submit', name: 'action', value: 'save' }, 'Save'),
      },
    })
    await opened(t)
    await userEvent.click(button('Save'))
    expect(t.events.submit.mock.calls[0]![0]).toStrictEqual({ one: 'a', many: ['a', 'b'], pick: ['x', 'y'] })
  })

  it('passes files', async () => {
    const t = mount({ slots: { content: () => h('label', ['File', h('input', { type: 'file', name: 'doc' })]) } })
    await opened(t)
    await userEvent.upload(control('doc'), new File(['hi'], 'hi.txt', { type: 'text/plain' }))
    expect(t.api.isDirty).toBe(true)
    form().requestSubmit()
    const data = t.events.submit.mock.calls[0]![0]
    expect(data.doc).toBeInstanceOf(File)
    expect((data.doc as File).name).toBe('hi.txt')
  })
})

describe('§6 result handling', () => {
  const notifications = () => region('notifications')

  const submitWith = async (t: Harness, outcome: unknown) => {
    t.events.submit.mockReturnValue(Promise.resolve(outcome))
    await userEvent.click(button('Save'))
    await vi.waitFor(() => expect(t.api.isSubmitting).toBe(false))
    await nextTick()
    await nextTick()
  }

  it('closes with reason success', async () => {
    const t = mount()
    await opened(t)
    type('name', 'Grace')
    await submitWith(t, undefined)
    await vi.waitFor(() => expect(t.events.openChange).toHaveBeenCalledWith(false, { reason: 'success' }))
    expect(t.events.dirtyChange).not.toHaveBeenCalled()
    await vi.waitFor(() => expect(t.events.closeComplete).toHaveBeenCalledOnce())
  })

  it('stays open and clean when closeOnSuccess is false, including values the consumer changed', async () => {
    const t = mount({
      props: {
        closeOnSuccess: false,
        onSubmit: async () => {
          t.props.title = 'Saved'
          t.slots.value = { content: () => [field('Name', 'name', { value: 'normalized' }), field('Email', 'email')] }
        },
      },
    })
    await opened(t)
    type('name', 'Grace')
    form().requestSubmit()
    await vi.waitFor(() => expect(t.api.submitResult).toEqual({ status: 'success' }))
    await vi.waitFor(() => expect(t.api.isDirty).toBe(false))
    expect(control('name').value).toBe('normalized')
    type('email', '')
    expect(t.api.isDirty).toBe(false)
    expect(t.events.openChange).not.toHaveBeenCalled()
  })

  it('has an always present polite live region', async () => {
    const t = mount()
    await opened(t)
    expect(notifications().getAttribute('role')).toBe('status')
    expect(notifications().textContent?.trim()).toBe('')
  })

  it('renders every error message as text, identified with its field', async () => {
    const t = mount({
      slots: {
        content: () => [
          h('label', ['Theme', h('select', { name: 'theme' }, [h('option', 'Light')])]),
          h('input', { name: 'code', 'aria-label': 'Access code' }),
          h('input', { name: 'bare' }),
          h('fieldset', [
            h('legend', 'Size'),
            h('label', ['Small', h('input', { type: 'radio', name: 'size', value: 's' })]),
            h('label', ['Large', h('input', { type: 'radio', name: 'size', value: 'l' })]),
          ]),
        ],
      },
    })
    await opened(t)
    type('code', '1')
    await submitWith(t, {
      status: 'error',
      errors: {
        global: ['Network error', 'Try later'],
        fields: { theme: 'Unavailable', code: 'Wrong', bare: 'Required', size: 'Pick one', ghost: 'Missing' },
      },
    })
    const alert = query('[data-fc-region="notifications"] [role="alert"]')
    expect(Array.from(alert.querySelectorAll('li'), (li) => li.textContent?.trim())).toEqual([
      'Network error',
      'Try later',
      'Theme: Unavailable',
      'Access code: Wrong',
      'bare: Required',
      'Size: Pick one',
      'ghost: Missing',
    ])
    expect(t.api.isDirty).toBe(true)
    expect(t.events.openChange).not.toHaveBeenCalled()
  })

  // reka-ui's Select and Checkbox submit through a hidden native control named after the field,
  // while the <label for> points at the visible control beside it.
  it('names a hidden stand-in control by the label of the visible control beside it', async () => {
    const t = mount({
      slots: {
        content: () => [
          h('div', [
            h('label', { for: 'plan-trigger' }, 'Plan'),
            h('button', { id: 'plan-trigger', type: 'button', role: 'combobox' }, 'Choose a plan'),
            h('select', { name: 'plan', 'aria-hidden': 'true', 'aria-label': 'plan', tabindex: -1 }, [
              h('option', { value: '' }, ''),
            ]),
          ]),
          h('div', [
            h('button', { id: 'terms-box', type: 'button', role: 'checkbox', 'aria-checked': 'false' }),
            h('input', { type: 'checkbox', name: 'terms', 'aria-hidden': 'true', 'aria-label': 'terms', tabindex: -1 }),
            h('label', { for: 'terms-box' }, 'I accept the terms'),
          ]),
        ],
      },
    })
    await opened(t)
    await submitWith(t, { status: 'error', errors: { fields: { plan: 'Choose a plan.', terms: 'Required.' } } })
    const alert = query('[data-fc-region="notifications"] [role="alert"]')
    expect(Array.from(alert.querySelectorAll('li'), (li) => li.textContent?.trim())).toEqual([
      'Plan: Choose a plan.',
      'I accept the terms: Required.',
    ])
  })

  it('takes a stand-in only from form controls and interactive roles', async () => {
    const t = mount({
      slots: {
        content: () => [
          h('div', [
            h('label', { for: 'plan-trigger' }, 'Plan'),
            h('button', { id: 'plan-trigger', type: 'button', role: 'combobox' }, 'Choose a plan'),
            // Nearer to the hidden control, but not something a user operates.
            h('span', { role: 'img', 'aria-label': 'Decoration' }),
            h('select', { name: 'plan', 'aria-hidden': 'true', 'aria-label': 'plan', tabindex: -1 }, [
              h('option', { value: '' }, ''),
            ]),
          ]),
        ],
      },
    })
    await opened(t)
    await submitWith(t, { status: 'error', errors: { fields: { plan: 'Choose a plan.' } } })
    const alert = query('[data-fc-region="notifications"] [role="alert"]')
    expect(Array.from(alert.querySelectorAll('li'), (li) => li.textContent?.trim())).toEqual(['Plan: Choose a plan.'])
  })

  it('lists field messages in the order of their fields, then messages for unknown names', async () => {
    const t = mount({
      slots: {
        content: () => [
          h('label', ['First', h('input', { name: 'first' })]),
          h('label', ['Second', h('input', { name: 'second' })]),
          h('label', ['Third', h('input', { name: 'third' })]),
        ],
      },
    })
    await opened(t)
    await submitWith(t, {
      status: 'error',
      errors: { global: ['Try again'], fields: { ghost: 'Missing', third: 'C', first: 'A', second: 'B' } },
    })
    const alert = query('[data-fc-region="notifications"] [role="alert"]')
    expect(Array.from(alert.querySelectorAll('li'), (li) => li.textContent?.trim())).toEqual([
      'Try again',
      'First: A',
      'Second: B',
      'Third: C',
      'ghost: Missing',
    ])
  })

  it('renders the blocked reason', async () => {
    const t = mount()
    await opened(t)
    await submitWith(t, { status: 'blocked', reason: 'Insufficient permissions' })
    expect(query('[role="alert"]').textContent).toContain('Insufficient permissions')
  })

  it('shows the configured generic message, not the exception text', async () => {
    const t = mount({ props: { labels: { genericError: 'Das ging schief.' } } })
    await opened(t)
    t.events.submit.mockImplementation(() => Promise.reject(new Error('SECRET')))
    await userEvent.click(button('Save'))
    await vi.waitFor(() => expect(notifications().textContent).toContain('Das ging schief.'))
    expect(document.body.textContent).not.toContain('SECRET')
  })

  it('does not move focus to the notifications', async () => {
    const t = mount()
    await opened(t)
    control('name').focus()
    t.events.submit.mockReturnValue(Promise.resolve({ status: 'blocked', reason: 'no' }))
    await userEvent.keyboard('{Enter}')
    await vi.waitFor(() => expect(notifications().textContent).toContain('no'))
    await sleep(30)
    expect(document.activeElement).toBe(control('name'))
  })

  it.each(['center', 'inline'] as const)('submits again from the retry button and keeps focus, %s', async (position) => {
    const t = mount({ props: { position, closeOnSuccess: false } })
    await opened(t)
    t.events.submit
      .mockReturnValueOnce({ status: 'error', errors: { global: ['x'] }, retryable: true })
      .mockReturnValue(new Promise(() => {}))
    const save = button('Save')
    await userEvent.click(save)
    await vi.waitFor(() => button('Try again'))
    expect(t.events.submit).toHaveBeenCalledOnce()
    expect(button('Try again').type).toBe('button')
    type('name', 'Grace')
    await userEvent.click(button('Try again'))
    await vi.waitFor(() => expect(t.api.isSubmitting).toBe(true))
    await sleep(20)
    expect(t.events.submit).toHaveBeenCalledTimes(2)
    const [data, details] = t.events.submit.mock.calls[1]!
    expect(data).toEqual({ name: 'Grace', email: '' })
    expect(details.submitter).toBe(save)
    // The inline wrapper takes focus; the form sits in the movable surface inside it.
    const container = position === 'center' ? dialog() : form().closest('[tabindex="-1"]')!
    expect(container.contains(document.activeElement)).toBe(true)
  })

  it('clears the messages while submitting again', async () => {
    const t = mount()
    await opened(t)
    await submitWith(t, { status: 'blocked', reason: 'Nope' })
    pending(t)
    await userEvent.click(button('Save'))
    await vi.waitFor(() => expect(notifications().textContent?.trim()).toBe(''))
  })

  it('gives submitResult to a notifications slot in place of the default', async () => {
    const t = mount({
      slots: {
        notifications: ({ submitResult }) =>
          submitResult?.status === 'blocked' ? h('p', `Custom: ${submitResult.reason}`) : null,
      },
    })
    await opened(t)
    await submitWith(t, { status: 'blocked', reason: 'Nope' })
    expect(notifications().textContent?.trim()).toBe('Custom: Nope')
  })
})

// Spec §8, Native Submission: constraint validation runs before `submit` unless it is turned off.
describe('nativeValidation', () => {
  const required = () => [h('label', ['Email', h('input', { name: 'email', type: 'email', required: true })])]

  it('lets the browser block an invalid form by default', async () => {
    const t = mount({ props: { closeOnSuccess: false }, slots: { content: required } })
    await opened(t)
    expect(form().hasAttribute('novalidate')).toBe(false)
    type('email', 'not an address')
    form().requestSubmit()
    await sleep(50)
    expect(t.events.submit).not.toHaveBeenCalled()
  })

  it('sets novalidate when false, so onSubmit gets the invalid values', async () => {
    const t = mount({ props: { closeOnSuccess: false, nativeValidation: false }, slots: { content: required } })
    await opened(t)
    expect(form().noValidate).toBe(true)
    type('email', 'not an address')
    form().requestSubmit()
    await vi.waitFor(() => expect(t.events.submit).toHaveBeenCalledOnce())
    expect(t.events.submit.mock.calls[0]![0]).toEqual({ email: 'not an address' })
  })
})
