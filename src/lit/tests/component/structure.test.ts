import { html, nothing } from 'lit'
import { describe, expect, it, vi } from 'vitest'
import { page } from 'vitest/browser'
import { $, mount, nameSlot, region, wait } from './helpers.js'

const order = (a: Element, b: Element) =>
  Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)

describe('structure (§8.1)', () => {
  it('renders header, one form, content, notifications and footer in order', async () => {
    const { element } = await mount()
    expect(element.querySelectorAll('form')).toHaveLength(1)
    const form = $(element, 'form')
    expect(form.id).toBe(element.formId)
    expect(order(region(element, 'header'), form)).toBe(true)
    expect(order(region(element, 'content'), region(element, 'notifications'))).toBe(true)
    expect(order(region(element, 'notifications'), region(element, 'footer'))).toBe(true)
    expect(form.contains(region(element, 'footer'))).toBe(true)
    expect(form.querySelector('input[name=name]')).not.toBeNull()
  })

  it('places an outsideForm footer after the form and links the submit button', async () => {
    const { element, submits } = await mount({ footerPlacement: 'outsideForm' })
    const form = $(element, 'form')
    const footer = region(element, 'footer')
    expect(form.contains(footer)).toBe(false)
    expect(order(form, footer)).toBe(true)
    const submit = $<HTMLButtonElement>(footer, 'button[type=submit]')
    expect(submit.getAttribute('form')).toBe(element.formId)
    submit.click()
    expect(submits).toEqual([{ name: 'Ada' }])
  })

  it('labels the dialog with an h2 title, defaulting to "Form"', async () => {
    const { element } = await mount({ formTitle: '  ' })
    const heading = $(element, 'h2')
    expect(heading.textContent?.trim()).toBe('Form')
    expect(heading.id).toBe(element.titleId)
    expect($(element, 'dialog').getAttribute('aria-labelledby')).toBe(element.titleId)
    expect($(element, 'form').hasAttribute('aria-labelledby')).toBe(false)
    expect($(element, 'dialog').hasAttribute('tabindex')).toBe(false)
    element.formTitle = 'Edit profile'
    element.headingLevel = 3
    await element.updateComplete
    expect($(element, 'h3').textContent?.trim()).toBe('Edit profile')
  })

  it('labels the form of an inline container, with no dialog', async () => {
    const { element } = await mount({ position: 'inline' })
    expect(element.querySelector('dialog')).toBeNull()
    expect($(element, 'form').getAttribute('aria-labelledby')).toBe(element.titleId)
  })

  it('hides a closed inline container', async () => {
    const { element } = await mount({ position: 'inline', open: false })
    expect($(element, 'form').checkVisibility()).toBe(false)
    expect(element.querySelector('input')).not.toBeNull()
    element.open = true
    await element.updateComplete
    expect($(element, 'form').checkVisibility()).toBe(true)
  })

  it('gives each container its own ids', async () => {
    const a = await mount({ position: 'inline' })
    const b = await mount({ position: 'inline' })
    expect(a.element.formId).not.toBe(b.element.formId)
    expect(a.element.titleId).not.toBe(b.element.titleId)
  })

  it('shows no default in place of a provided slot that renders nothing', async () => {
    const { element } = await mount({
      slots: { ...nameSlot, header: () => nothing, footer: () => nothing, notifications: () => nothing },
      onSubmit: () => ({ status: 'blocked', reason: 'No' }),
    })
    $(element, 'form').dispatchEvent(new SubmitEvent('submit', { cancelable: true, bubbles: true }))
    await element.updateComplete
    expect(element.querySelector('h2')).toBeNull()
    expect(element.querySelector('button')).toBeNull()
    expect(region(element, 'notifications').textContent?.trim()).toBe('')
  })

  it('passes slot data to every slot and keeps it current', async () => {
    const seen = new Map<string, unknown>()
    const slot = (name: string) => (data: object) => {
      seen.set(name, { ...data })
      return html`<span></span>`
    }
    const { element } = await mount({
      slots: { header: slot('header'), content: slot('content'), footer: slot('footer'), notifications: slot('notifications') },
    })
    for (const value of seen.values()) {
      expect(value).toMatchObject({ formId: element.formId, titleId: element.titleId, isDirty: false })
    }
    expect(seen.size).toBe(4)
  })

  it('has a polite status region while open', async () => {
    const { element } = await mount()
    expect(region(element, 'notifications').getAttribute('role')).toBe('status')
  })

  it('defers slot content with lazy until the first opening', async () => {
    const content = vi.fn(() => html`<input name="x" />`)
    const { element } = await mount({ lazy: true, open: false, slots: { content } })
    expect(content).not.toHaveBeenCalled()
    element.open = true
    await element.updateComplete
    expect(element.querySelector('input[name=x]')).not.toBeNull()
  })

  it('renders content while closed without lazy', async () => {
    const { element } = await mount({ open: false })
    expect(element.querySelector('input[name=name]')).not.toBeNull()
    expect($<HTMLDialogElement>(element, 'dialog').open).toBe(false)
  })

  it('takes scrolling regions without focusable content into the tab order', async () => {
    const { element } = await mount({
      slots: { content: () => html`<div style="height: 3000px">Long text</div>` },
    })
    await wait(50)
    expect(region(element, 'content').getAttribute('tabindex')).toBe('0')
  })
})

describe('positions (§3, §5, §10)', () => {
  it.each(['center', 'left', 'right', 'top', 'bottom'] as const)('%s is a modal dialog', async (position) => {
    const { element } = await mount({ position })
    const dialog = $<HTMLDialogElement>(element, 'dialog')
    expect(dialog.matches(':modal')).toBe(true)
    const box = dialog.getBoundingClientRect()
    const edges = {
      left: Math.round(box.left),
      top: Math.round(box.top),
      right: Math.round(window.innerWidth - box.right),
      bottom: Math.round(window.innerHeight - box.bottom),
    }
    if (position === 'center') {
      expect(Math.abs(edges.left - edges.right)).toBeLessThanOrEqual(1)
      expect(Math.abs(edges.top - edges.bottom)).toBeLessThanOrEqual(1)
    } else {
      expect(edges[position]).toBe(0)
    }
  })

  it('ignores an invalid position', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { element } = await mount({ position: 'left' })
    Reflect.set(element, 'position', 'middle')
    await element.updateComplete
    expect(element.effectivePosition).toBe('left')
    expect(warn).toHaveBeenCalled()
    warn.mockRestore()
  })

  it('follows the breakpoint and keeps the same controls', async () => {
    const { element, calls } = await mount({ position: 'right' })
    const input = $<HTMLInputElement>(element, 'input[name=name]')
    input.value = 'Grace'
    input.focus()
    await page.viewport(500, 800)
    await expect.poll(() => element.effectivePosition).toBe('bottom')
    await element.updateComplete
    expect($(element, 'input[name=name]')).toBe(input)
    expect(input.value).toBe('Grace')
    expect(document.activeElement).toBe(input)
    expect(calls).toEqual([])
  })

  it('keeps values and focus when the consumer switches to inline and back (A-22)', async () => {
    const { element } = await mount()
    const input = $<HTMLInputElement>(element, 'input[name=name]')
    input.value = 'Grace'
    input.focus()
    for (const position of ['inline', 'center'] as const) {
      element.position = position
      await element.updateComplete
      expect($(element, 'input[name=name]')).toBe(input)
      expect(document.activeElement).toBe(input)
    }
    expect($<HTMLDialogElement>(element, 'dialog').matches(':modal')).toBe(true)
  })

  it('stays modal after being moved in the document', async () => {
    const { element } = await mount()
    const wrapper = document.createElement('div')
    document.body.append(wrapper)
    wrapper.append(element)
    await expect.poll(() => $<HTMLDialogElement>(element, 'dialog').matches(':modal')).toBe(true)
    expect(element.isConnected).toBe(true)
  })
})
