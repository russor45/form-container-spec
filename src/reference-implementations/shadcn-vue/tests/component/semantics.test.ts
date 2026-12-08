import axe from 'axe-core'
import { describe, expect, it, vi } from 'vitest'
import { page } from 'vitest/browser'
import { h, nextTick } from 'vue'
import { FormContainerContent, FormContainerDescription, FormContainerTitle } from '../../registry/new-york-v4/ui/form-container/index.js'
import type { Position } from '../../registry/new-york-v4/ui/form-container/index.js'
import { expectMessage } from './console.js'
import { button, dialog, field, form, mount, opened, query, region, sleep } from './harness.js'

const POSITIONED = ['center', 'left', 'right', 'top', 'bottom'] as const
const ALL: Position[] = [...POSITIONED, 'inline']

const heading = (): HTMLElement => query('h1, h2, h3, h4, h5, h6')

describe('§3 positions', () => {
  it.each(POSITIONED)('§10 renders %s as a modal dialog labelled by its title', async (position) => {
    const t = mount({ props: { position, title: 'Edit profile' } })
    await opened(t)
    expect(dialog().getAttribute('aria-modal')).toBe('true')
    expect(dialog().getAttribute('aria-labelledby')).toBe(heading().id)
    expect(heading().textContent).toBe('Edit profile')
    expect(dialog().contains(form())).toBe(true)
    expect(t.api.effectivePosition).toBe(position)
  })

  it('renders inline in the document flow without dialog semantics', async () => {
    const t = mount({ props: { position: 'inline' } })
    await opened(t)
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    expect(t.host.contains(form())).toBe(true)
    expect(form().getAttribute('aria-labelledby')).toBe(heading().id)
  })

  it.each([
    ['left', (r: DOMRect) => [r.left, r.top, r.bottom], [0, 0, 800]],
    ['right', (r: DOMRect) => [r.right, r.top, r.bottom], [1280, 0, 800]],
    ['top', (r: DOMRect) => [r.top, r.left, r.right], [0, 0, 1280]],
    ['bottom', (r: DOMRect) => [r.bottom, r.left, r.right], [800, 0, 1280]],
    ['center', (r: DOMRect) => [r.left + r.right, r.top + r.bottom], [1280, 800]],
  ] as const)('anchors %s accordingly', async (position, measure, expected) => {
    const t = mount({ props: { position } })
    await opened(t)
    await vi.waitFor(() => {
      measure(dialog().getBoundingClientRect()).forEach((value, i) => expect(value).toBeCloseTo(expected[i]!, 0))
    })
  })

  it('ignores a value outside the six positions and warns', async () => {
    const t = mount({ props: { position: 'sideways' as Position } })
    await opened(t)
    expect(t.api.effectivePosition).toBe('center')
    expectMessage(/Invalid position/)
  })

  it('keeps the last valid position when given an invalid one', async () => {
    const t = mount({ props: { position: 'left' } })
    await opened(t)
    t.props.position = 'sideways'
    await nextTick()
    expect(t.api.effectivePosition).toBe('left')
    expectMessage(/Invalid position/)
  })
})

describe('§8.1 structure', () => {
  const order = (...elements: Element[]): boolean =>
    elements.every((element, i) =>
      i === 0 || Boolean(elements[i - 1]!.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING))

  it.each(ALL)('%s renders exactly one form with a unique id', async (position) => {
    const t = mount({ props: { position } })
    await opened(t)
    expect(document.querySelectorAll('form')).toHaveLength(1)
    expect(form().id).toBe(t.api.formId)
    expect(document.querySelectorAll(`[id="${form().id}"]`)).toHaveLength(1)
  })

  it('gives two containers different ids', async () => {
    const t = mount({ props: { position: 'inline' } })
    await opened(t)
    const other = mount({ props: { position: 'inline' } })
    await nextTick()
    expect(document.querySelectorAll('form')).toHaveLength(2)
    expect(t.api.formId).not.toBe(other.api.formId)
    expect(t.api.titleId).not.toBe(other.api.titleId)
  })

  it('orders header, form (content, notifications, footer) inside the form by default', async () => {
    const t = mount()
    await opened(t)
    expect(order(region('header'), form(), region('content'), region('notifications'), region('footer'))).toBe(true)
    expect(form().contains(region('header'))).toBe(false)
    for (const name of ['content', 'notifications', 'footer'] as const) {
      expect(form().contains(region(name))).toBe(true)
    }
  })

  it('places the footer after the form when footerPlacement is outsideForm', async () => {
    const t = mount({ props: { footerPlacement: 'outsideForm' } })
    await opened(t)
    expect(form().contains(region('footer'))).toBe(false)
    expect(dialog().contains(region('footer'))).toBe(true)
    expect(order(form(), region('footer'))).toBe(true)
  })

  it.each(ALL)('%s exposes no landmark for any region', async (position) => {
    const t = mount({ props: { position } })
    await opened(t)
    for (const name of ['header', 'content', 'notifications', 'footer'] as const) {
      expect(region(name).tagName).toBe('DIV')
    }
    expect(document.querySelectorAll('header, footer, main, section, nav, aside')).toHaveLength(0)
    expect(document.querySelectorAll('[role="banner"], [role="contentinfo"], [role="region"], [role="main"]')).toHaveLength(0)
    expect(region('header').getAttribute('role')).toBeNull()
    expect(region('header').getAttribute('aria-level')).toBeNull()
  })

  it('exposes the inline form as a named form landmark without role or aria-label', async () => {
    const t = mount({ props: { position: 'inline', title: 'Shipping address' } })
    await opened(t)
    expect(form().getAttribute('role')).toBeNull()
    expect(form().getAttribute('aria-label')).toBeNull()
    await expect.element(page.getByRole('form', { name: 'Shipping address' })).toBeInTheDocument()
  })

  it('does not name the form inside a positioned container', async () => {
    const t = mount()
    await opened(t)
    for (const attribute of ['aria-label', 'aria-labelledby', 'title', 'name']) {
      expect(form().getAttribute(attribute)).toBeNull()
    }
  })

  it.each(ALL)('%s keeps regions out of the tab sequence', async (position) => {
    const t = mount({ props: { position } })
    await opened(t)
    for (const name of ['header', 'content', 'notifications', 'footer'] as const) {
      expect(region(name).tabIndex).toBeLessThan(0)
    }
  })

  it('makes a scrolling region without focusable content keyboard scrollable', async () => {
    const t = mount({ slots: { content: () => h('div', { style: 'height: 3000px' }, 'Long terms') } })
    await opened(t)
    await vi.waitFor(() => expect(region('content').getAttribute('tabindex')).toBe('0'))
  })

  it('does not add a tab stop to a scrolling region that has focusable content', async () => {
    const t = mount({ slots: { content: () => [h('div', { style: 'height: 3000px' }), field('Name', 'name')] } })
    await opened(t)
    await sleep(100)
    expect(region('content').getAttribute('tabindex')).toBeNull()
  })

  it.each(ALL)('%s has no axe violations', async (position) => {
    const t = mount({
      props: { position, title: 'Edit profile', description: 'Update your details.', class: 'duration-0' },
    })
    await opened(t)
    await sleep(300)
    const target = position === 'inline' ? t.host : dialog()
    const results = await axe.run(target, { rules: { region: { enabled: false } } })
    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})

describe('§8.1 header region', () => {
  it('renders a default h2 title "Form"', async () => {
    const t = mount()
    await opened(t)
    expect(heading().tagName).toBe('H2')
    expect(heading().textContent).toBe('Form')
    expect(heading().id).toBe(t.api.titleId)
    expect(region('header').contains(heading())).toBe(true)
  })

  it('falls back to the labels title, also for a blank title', async () => {
    const t = mount({ props: { title: '  ', labels: { title: 'Formular' } } })
    await opened(t)
    expect(heading().textContent).toBe('Formular')
  })

  it('honours titleLevel', async () => {
    const t = mount({ props: { titleLevel: 3 } })
    await opened(t)
    expect(heading().tagName).toBe('H3')
  })

  it('gives positioned containers a labelled, non-submitting close button', async () => {
    const t = mount({ props: { labels: { close: 'Schließen' } } })
    await opened(t)
    expect(button('Schließen').type).toBe('button')
    expect(region('header').contains(button('Schließen'))).toBe(true)
  })

  it('gives inline containers no close button', async () => {
    const t = mount({ props: { position: 'inline' } })
    await opened(t)
    expect(region('header').querySelector('button')).toBeNull()
  })

  it('describes the dialog only when there is a description', async () => {
    const t = mount()
    await opened(t)
    expect(dialog().hasAttribute('aria-describedby')).toBe(false)
    t.props.description = 'Update your details.'
    await vi.waitFor(() => expect(dialog().getAttribute('aria-describedby')).toBeTruthy())
    expect(document.getElementById(dialog().getAttribute('aria-describedby')!)?.textContent).toBe('Update your details.')
  })

  it('labels the container through a custom header using titleId', async () => {
    const t = mount({ slots: { header: ({ titleId }) => h('h1', { id: titleId }, 'Custom') } })
    await opened(t)
    expect(document.querySelectorAll('h1, h2')).toHaveLength(1)
    expect(dialog().getAttribute('aria-labelledby')).toBe(heading().id)
  })

  it('offers title and description components for custom headers', async () => {
    const t = mount({
      props: { titleLevel: 4 },
      slots: {
        header: () => [
          h(FormContainerTitle, null, () => 'Composed title'),
          h(FormContainerDescription, null, () => 'Composed description'),
        ],
      },
    })
    await opened(t)
    expect(heading().tagName).toBe('H4')
    expect(heading().id).toBe(t.api.titleId)
    await vi.waitFor(() => expect(dialog().getAttribute('aria-describedby')).toBeTruthy())
  })

  it.each([
    ['no heading', () => h('div', 'Title')],
    ['a heading without the id', () => h('h2', 'Title')],
    ['two headings with the id', ({ titleId }: { titleId: string }) => [h('h2', { id: titleId }, 'A'), h('h2', { id: titleId }, 'B')]],
  ])('warns when a custom header has %s', async (_, header) => {
    const t = mount({ props: { position: 'inline' }, slots: { header } })
    await opened(t)
    await vi.waitFor(() => expectMessage(/header slot must render exactly one native heading/))
  })
})

describe('§8.1 footer region', () => {
  const footerButtons = (): HTMLButtonElement[] => Array.from(region('footer').querySelectorAll('button'))

  it('renders exactly a cancel and a save button, in DOM and visual order', async () => {
    const t = mount()
    await opened(t)
    expect(footerButtons().map((b) => [b.textContent?.trim(), b.type])).toEqual([['Cancel', 'button'], ['Save', 'submit']])
    const [cancel, save] = footerButtons()
    expect(cancel!.getBoundingClientRect().left).toBeLessThan(save!.getBoundingClientRect().left)
    expect(getComputedStyle(region('footer')).flexDirection).toBe('row')
    for (const b of footerButtons()) expect(getComputedStyle(b).order).toBe('0')
  })

  it('keeps the visual order on a narrow viewport', async () => {
    await page.viewport(360, 700)
    const t = mount()
    await opened(t)
    expect(getComputedStyle(region('footer')).flexDirection).toBe('row')
  })

  it('uses configured labels and never an empty one', async () => {
    const t = mount({ props: { labels: { submit: 'Speichern', cancel: '' } } })
    await opened(t)
    expect(footerButtons().map((b) => b.textContent?.trim())).toEqual(['Cancel', 'Speichern'])
  })

  it('links the save button to the form only when the footer is outside it', async () => {
    const t = mount({ props: { footerPlacement: 'outsideForm' } })
    await opened(t)
    expect(button('Save').getAttribute('form')).toBe(t.api.formId)
    expect(button('Save').form).toBe(form())
    t.props.footerPlacement = 'insideForm'
    await nextTick()
    expect(button('Save').hasAttribute('form')).toBe(false)
  })

  it('passes formId to a custom footer', async () => {
    const t = mount({
      props: { footerPlacement: 'outsideForm' },
      slots: { footer: ({ formId }) => h('button', { type: 'submit', form: formId }, 'Go') },
    })
    await opened(t)
    expect(button('Go').form).toBe(form())
  })

  it('warns about a submit button outside the form without form={formId}', async () => {
    const t = mount({
      props: { footerPlacement: 'outsideForm' },
      slots: { footer: () => h('button', 'Go') },
    })
    await opened(t)
    await vi.waitFor(() => expectMessage(/without form="/))
  })
})

describe('§8.1 content region', () => {
  it('renders the content slot inside the form', async () => {
    const t = mount({ props: { contentClass: 'my-content' } })
    await opened(t)
    expect(region('content').querySelector('[name="name"]')).not.toBeNull()
    expect(region('content').classList.contains('my-content')).toBe(true)
  })

  it('falls back to the default slot, with the dedicated content component', async () => {
    const t = mount({
      slots: { content: undefined, default: () => h(FormContainerContent, null, () => field('City', 'city')) },
    })
    await opened(t)
    expect(region('content').querySelector('[name="city"]')).not.toBeNull()
  })

  it('warns when there is no content', async () => {
    const t = mount({ slots: { content: undefined } })
    await opened(t)
    expectMessage(/content slot/)
  })

  it('warns about named controls outside the content region', async () => {
    const t = mount({ slots: { footer: () => h('input', { name: 'stray' }) } })
    await opened(t)
    await vi.waitFor(() => expectMessage(/outside the content region/))
  })

  it('warns about a nested form', async () => {
    const t = mount({ slots: { content: () => h('form', [field('Name', 'name')]) } })
    await opened(t)
    await vi.waitFor(() => expectMessage(/nested <form>/))
  })
})
