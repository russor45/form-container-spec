import { html } from 'lit'
import { describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import type { SubmitResult } from '../../src/index.js'
import { $, mount, nameSlot, pending, region, type, wait } from './helpers.js'

const nameInput = (element: Element) => $<HTMLInputElement>(element, 'input[name=name]')
const dialogOf = (element: Element) => $<HTMLDialogElement>(element, 'dialog')
const button = (element: Element, text: string) => {
  const found = [...element.querySelectorAll('button')].find((b) => b.textContent?.trim() === text)
  if (!found) throw new Error(`No button ${text}`)
  return found
}

describe('submission (§6)', () => {
  it('submits form data once from Enter, cancelling native submission', async () => {
    const { element, submits } = await mount()
    const events: Event[] = []
    element.addEventListener('submit', (event) => events.push(event))
    nameInput(element).focus()
    await userEvent.keyboard('{Enter}')
    expect(submits).toEqual([{ name: 'Ada' }])
    expect(events[0]?.defaultPrevented).toBe(true)
  })

  it('shows field and global messages with labels', async () => {
    const { element } = await mount({}, () => ({
      status: 'error',
      errors: { fields: { name: 'Too short', ghost: 'Missing' }, global: ['Offline'] },
    }))
    button(element, 'Save').click()
    await element.updateComplete
    const text = region(element, 'notifications').textContent
    expect(text).toContain('Offline')
    expect(text).toMatch(/Name: Too short/)
    expect(text).toMatch(/ghost: Missing/)
  })

  it.each(['center', 'inline'] as const)('submits again from the retry button and keeps focus, %s', async (position) => {
    let attempt = 0
    const { element, submits } = await mount({ position }, () =>
      ++attempt === 1
        ? { status: 'error', errors: { global: ['Offline'] }, retryable: true }
        : new Promise<void>(() => {}))
    const save = button(element, 'Save')
    save.click()
    await element.updateComplete
    expect(submits).toHaveLength(1)
    type(nameInput(element), 'Grace')
    await userEvent.click(button(element, 'Retry'))
    await element.updateComplete
    await wait(20)
    expect(submits).toEqual([{ name: 'Ada' }, { name: 'Grace' }])
    expect(element.isSubmitting).toBe(true)
    expect(element.querySelector('[data-fcs-container]')!.contains(document.activeElement)).toBe(true)
  })

  it('names a radio group by its legend and ignores option text in labels', async () => {
    const { element } = await mount(
      {
        slots: {
          content: () => html`
            <fieldset>
              <legend>Plan</legend>
              <label><input type="radio" name="plan" value="a" /> Basic</label>
              <label><input type="radio" name="plan" value="b" /> Pro</label>
            </fieldset>
            <label>Theme <select name="theme"><option>Light</option></select></label>
          `,
        },
      },
      () => ({ status: 'error', errors: { fields: { plan: 'Pick one', theme: 'Bad' } } }),
    )
    button(element, 'Save').click()
    await element.updateComplete
    const text = region(element, 'notifications').textContent
    expect(text).toMatch(/Plan: Pick one/)
    expect(text).toMatch(/Theme: Bad/)
    expect(text).not.toContain('Light')
  })

  it('locks editing while submitting without changing the data, then restores focus', async () => {
    const result = pending<SubmitResult>()
    const { element } = await mount({}, () => result.promise)
    const input = nameInput(element)
    input.focus()
    await userEvent.keyboard('{Enter}')
    await element.updateComplete
    expect(element.isSubmitting).toBe(true)
    expect(input.closest('[inert]')).not.toBeNull()
    expect(input.disabled).toBe(false)
    expect(new FormData($<HTMLFormElement>(element, 'form')).get('name')).toBe('Ada')
    expect(dialogOf(element).contains(document.activeElement)).toBe(true)
    expect(document.activeElement).not.toBe(input)
    result.resolve({ status: 'blocked', reason: 'Not now' })
    await expect.poll(() => document.activeElement).toBe(input)
    expect(input.closest('[inert]')).toBeNull()
  })

  it('locks named controls outside the content region', async () => {
    const result = pending()
    const { element } = await mount(
      {
        footerPlacement: 'outsideForm',
        slots: {
          ...nameSlot,
          footer: ({ formId }) =>
            html`<input name="note" form=${formId} /><button type="submit" form=${formId}>Go</button>`,
        },
      },
      () => result.promise,
    )
    button(element, 'Go').click()
    await element.updateComplete
    const note = $<HTMLInputElement>(element, 'input[name=note]')
    expect(note.inert).toBe(true)
    expect(button(element, 'Go').inert).toBe(false)
    result.resolve()
    await expect.poll(() => note.inert).toBe(false)
  })
})

describe('the notifications region while submitting (§8)', () => {
  it('is not inert, but a named control inside it is locked', async () => {
    const result = pending()
    const { element } = await mount(
      { slots: { ...nameSlot, notifications: () => html`<input name="note" />` } },
      () => result.promise,
    )
    button(element, 'Save').click()
    await element.updateComplete
    expect(element.isSubmitting).toBe(true)
    expect(region(element, 'notifications').closest('[inert]')).toBeNull()
    const note = $<HTMLInputElement>(element, 'input[name=note]')
    expect(note.inert).toBe(true)
    result.resolve()
    await expect.poll(() => note.inert).toBe(false)
  })
})

describe('dirty tracking (§8)', () => {
  it('follows input events, including controls outside the form', async () => {
    const { element } = await mount({
      footerPlacement: 'outsideForm',
      slots: { ...nameSlot, footer: ({ formId }) => html`<input name="note" form=${formId} />` },
    })
    type(nameInput(element), 'Grace')
    expect(element.isDirty).toBe(true)
    type(nameInput(element), 'Ada')
    expect(element.isDirty).toBe(false)
    type($<HTMLInputElement>(element, 'input[name=note]'), 'x')
    expect(element.isDirty).toBe(true)
  })

  it('sees a value that a consumer handler changes during input', async () => {
    const { element } = await mount({
      slots: {
        content: () =>
          html`<input name="name" value="Ada" @input=${(e: Event) => ((e.target as HTMLInputElement).value = 'Ada')} />`,
      },
    })
    type(nameInput(element), 'Grace')
    expect(element.isDirty).toBe(false)
  })

  it('updates after a reset has been applied', async () => {
    const { element } = await mount()
    type(nameInput(element), 'Grace')
    $<HTMLFormElement>(element, 'form').reset()
    await wait(10)
    expect(element.isDirty).toBe(false)
  })

  it('discards entered values when reopened', async () => {
    const { element } = await mount()
    type(nameInput(element), 'Grace')
    element.open = false
    await element.updateComplete
    element.open = true
    await element.updateComplete
    expect(nameInput(element).value).toBe('Ada')
    expect(element.isDirty).toBe(false)
  })
})

describe('closing (§8)', () => {
  it('requests closing from Cancel, Escape and the backdrop without closing itself', async () => {
    const { element, calls } = await mount()
    button(element, 'Cancel').click()
    await userEvent.keyboard('{Escape}')
    await userEvent.click(document.documentElement, { position: { x: 5, y: 5 }, force: true })
    expect(calls.map((c) => c.reason)).toEqual(['cancel', 'escape', 'outside'])
    expect(dialogOf(element).open).toBe(true)
  })

  it('stays open through repeated Escape on a guarded dirty form', async () => {
    const { element, calls } = await mount({ preventCloseWhenDirty: true })
    type(nameInput(element), 'Grace')
    nameInput(element).focus()
    await userEvent.keyboard('{Escape}{Escape}{Escape}')
    expect(calls).toEqual([])
    expect(dialogOf(element).matches(':modal')).toBe(true)
  })

  it('leaves an Escape that content handled alone', async () => {
    const { element, calls } = await mount({
      slots: { content: () => html`<input name="name" @keydown=${(e: Event) => e.preventDefault()} />` },
    })
    nameInput(element).focus()
    await userEvent.keyboard('{Escape}')
    expect(calls).toEqual([])
  })

  it('reopens a dialog that was closed behind its back', async () => {
    const { element } = await mount()
    dialogOf(element).close()
    await expect.poll(() => dialogOf(element).matches(':modal')).toBe(true)
  })

  it('closes after an exit transition, returns focus and calls onCloseComplete once', async () => {
    const opener = document.createElement('button')
    document.body.append(opener)
    opener.focus()
    const complete = vi.fn()
    const { element } = await mount({ onCloseComplete: complete })
    element.open = false
    expect(complete).not.toHaveBeenCalled()
    await expect.poll(() => complete.mock.calls.length).toBe(1)
    expect(dialogOf(element).open).toBe(false)
    expect(document.activeElement).toBe(opener)
  })

  it('completes the exit of an inline container', async () => {
    const complete = vi.fn()
    const { element } = await mount({ position: 'inline', onCloseComplete: complete })
    element.open = false
    await expect.poll(() => complete.mock.calls.length).toBe(1)
    expect($(element, 'form').checkVisibility()).toBe(false)
  })

  it('ignores a settlement after removal', async () => {
    const result = pending()
    const changes = vi.fn()
    const { element } = await mount({}, () => result.promise)
    button(element, 'Save').click()
    element.addEventListener('fcs-state-change', changes)
    element.remove()
    await wait(0)
    result.resolve()
    await wait(0)
    expect(changes).not.toHaveBeenCalled()
  })
})

describe('focus (§8.1)', () => {
  it('prefers autofocus, then the first content control, then the dialog', async () => {
    const a = await mount({
      slots: { content: () => html`<input name="a" /><input name="b" autofocus />` },
    })
    expect(document.activeElement?.getAttribute('name')).toBe('b')
    a.element.remove()
    const b = await mount()
    expect(document.activeElement).toBe(nameInput(b.element))
    b.element.remove()
    const c = await mount({ slots: { content: () => html`<p>Nothing to focus</p>` } })
    expect(document.activeElement).toBe(dialogOf(c.element))
  })

  it('wraps Tab at both ends of a modal container', async () => {
    const { element } = await mount()
    button(element, 'Save').focus()
    await userEvent.tab()
    expect(document.activeElement).toBe(nameInput(element))
    await userEvent.tab({ shift: true })
    expect(document.activeElement).toBe(button(element, 'Save'))
  })
})

describe('events and callbacks', () => {
  it('announces state changes and close requests as events', async () => {
    const { element } = await mount()
    const seen: string[] = []
    for (const name of ['fcs-state-change', 'fcs-open-change']) {
      element.addEventListener(name, () => seen.push(name))
    }
    type(nameInput(element), 'Grace')
    element.requestClose('cancel')
    expect(seen).toEqual(['fcs-state-change', 'fcs-open-change'])
  })
})

describe('robustness', () => {
  it('captures the baseline even if content reports a failed update', async () => {
    class Broken extends HTMLElement {
      get updateComplete() {
        return Promise.reject(new Error('render failed'))
      }
    }
    if (!customElements.get('fcs-test-broken')) customElements.define('fcs-test-broken', Broken)
    const { element } = await mount({
      slots: { content: () => html`<input name="name" value="Ada" /><fcs-test-broken></fcs-test-broken>` },
    })
    type(nameInput(element), 'Grace')
    expect(element.isDirty).toBe(true)
  })

  it('keeps the opener when reopened during the exit', async () => {
    const opener = document.createElement('button')
    document.body.append(opener)
    opener.focus()
    const complete = vi.fn()
    const { element } = await mount({ onCloseComplete: complete })
    element.open = false
    await element.updateComplete
    element.open = true
    await element.updateComplete
    expect(complete).not.toHaveBeenCalled()
    element.open = false
    await expect.poll(() => complete.mock.calls.length).toBe(1)
    expect(document.activeElement).toBe(opener)
  })
})

describe('dirty inactivity (§8)', () => {
  it('is configured by the dirty-inactivity-ms attribute', async () => {
    const listener = vi.fn()
    const { element } = await mount({ onDirtyInactivity: listener })
    element.setAttribute('dirty-inactivity-ms', '100')
    await element.updateComplete
    expect(element.dirtyInactivityMs).toBe(100)
    type(nameInput(element), 'Grace')
    await expect.poll(() => listener.mock.calls).toEqual([[]])
  })

  it.each(['onDirtyInactivity', 'dirtyInactivityMs'] as const)(
    'stops a running timer when %s is removed',
    async (property) => {
      const listener = vi.fn()
      const { element } = await mount({ onDirtyInactivity: listener, dirtyInactivityMs: 100 })
      const given = element[property]
      type(nameInput(element), 'Grace')
      Object.assign(element, { [property]: undefined })
      await element.updateComplete
      Object.assign(element, { [property]: given })
      await wait(300)
      expect(listener).not.toHaveBeenCalled()
      type(nameInput(element), 'Linus')
      await expect.poll(() => listener.mock.calls.length).toBe(1)
    },
  )

  it('starts afresh after the element is removed and added again', async () => {
    const listener = vi.fn()
    const { element } = await mount({ onDirtyInactivity: listener, dirtyInactivityMs: 100 })
    type(nameInput(element), 'Grace')
    element.remove()
    await wait(300)
    expect(listener).not.toHaveBeenCalled()
    document.body.append(element)
    await element.updateComplete
    type(nameInput(element), 'Linus')
    await expect.poll(() => listener.mock.calls.length).toBe(1)
  })

  it('reports an error from the callback without breaking the container', async () => {
    const errors: unknown[] = []
    const onError = (event: ErrorEvent) => {
      errors.push(event.error)
      event.preventDefault()
    }
    window.addEventListener('error', onError)
    const thrown = new Error('from the consumer')
    const { element } = await mount({
      dirtyInactivityMs: 50,
      onDirtyInactivity: () => {
        throw thrown
      },
    })
    type(nameInput(element), 'Grace')
    await expect.poll(() => errors).toEqual([thrown])
    expect(element.isDirty).toBe(true)
    window.removeEventListener('error', onError)
  })
})
