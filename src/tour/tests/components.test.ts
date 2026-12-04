import { html, render } from 'lit'
import { describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { FcsDemo } from '../src/lib/demo.ts'
import type { Lesson } from '../src/lib/lesson.ts'
import { SPEC } from '../src/lib/spec-links.ts'
import { mountLesson, openDemo, settle, wait } from './helpers.ts'

class StubDemo extends FcsDemo {
  override setup() {
    return {
      position: 'center' as const,
      formTitle: 'Stub form',
      slots: { content: () => html`<label>Name <input name="name" /></label>` },
      onSubmit: () => undefined,
    }
  }
}
customElements.define('stub-demo', StubDemo)

const stub = (slug: string, number: number): Lesson => ({
  slug,
  number,
  title: `Stub problem ${number}`,
  why: 'Because stubs.',
  steps: [
    { text: 'Open the form.', done: (log) => log.some((e) => e.kind === 'open-change') },
    { text: 'Save it.', done: (log) => log.some((e) => e.kind === 'submit') },
  ],
  demo: (ctx) => html`<stub-demo .ctx=${ctx}></stub-demo>`,
  whatHappened: 'The stub opened.',
  code: { source: '<FormContainer\n  open={open}\n/>', highlight: [2] },
  spec: { label: 'Spec §8', href: `${SPEC}#8-container-lifecycle` },
})

describe('tour-lesson', () => {
  it('renders the heading, steps, a collapsed code panel and the spec link', async () => {
    const { root } = await mountLesson(stub('stub', 1))
    expect(root.querySelector('h2')!.textContent!.replace(/\s+/g, ' ').trim()).toBe('1. Stub problem 1')
    expect(root.getAttribute('aria-labelledby')).toBe('stub-title')
    expect(root.querySelectorAll('tour-steps li')).toHaveLength(2)
    const details = root.querySelector('details')!
    expect(details.open).toBe(false)
    expect(details.querySelector('summary')!.textContent).toContain('How you turn it on')
    expect(root.querySelector<HTMLAnchorElement>('a[data-spec]')!.href.startsWith(SPEC)).toBe(true)
  })

  it('shows "What happened" only after the demo is used', async () => {
    const { root } = await mountLesson(stub('stub', 1))
    const happened = root.querySelector<HTMLElement>('[data-what-happened]')!
    expect(happened.hidden).toBe(true)
    await openDemo(root, 'fcs')
    await settle(root)
    expect(happened.hidden).toBe(false)
    expect(happened.textContent).toContain('The stub opened.')
  })

  it('tour-steps marks a step done when its predicate holds', async () => {
    const { root } = await mountLesson(stub('stub', 1))
    const items = () => [...root.querySelectorAll('tour-steps li')]
    expect(items()[0]!.hasAttribute('data-done')).toBe(false)
    await openDemo(root, 'fcs')
    await settle(root)
    expect(items()[0]!.hasAttribute('data-done')).toBe(true)
    expect(items()[0]!.textContent).toContain('done')
    expect(items()[1]!.hasAttribute('data-done')).toBe(false)
  })

  it('tour-inspector shows the state and logs events, newest first', async () => {
    const { root } = await mountLesson(stub('stub', 1))
    const inspector = root.querySelector('tour-inspector')!
    expect(inspector.querySelector('[data-state-badge]')!.textContent).toContain('closed')
    await openDemo(root, 'fcs')
    await settle(root)
    expect(inspector.querySelector('[data-state-badge]')!.textContent).toContain('idle')
    expect(inspector.querySelector('ol[aria-label="Event log"] li')!.textContent).toContain('open-change')
  })
})

describe('tour-compare', () => {
  const mountCompare = async () => {
    const container = document.createElement('div')
    document.body.append(container)
    render(
      html`<tour-compare .typical=${html`<p>Typical side</p>`} .fcs=${html`<p>FCS side</p>`}></tour-compare>`,
      container,
    )
    await settle(container)
    const column = (name: string) => container.querySelector<HTMLElement>(`[data-column="${name}"]`)!
    const visible = (el: HTMLElement) => el.getBoundingClientRect().height > 0
    return { container, column, visible }
  }

  it('shows both columns, titled, on a wide screen', async () => {
    const { container, column, visible } = await mountCompare()
    expect(visible(column('typical'))).toBe(true)
    expect(visible(column('fcs'))).toBe(true)
    expect(container.textContent).toContain('A typical hand-rolled form')
    expect(container.textContent).toContain('FormContainer')
  })

  it('stacks to one column with a toggle below 768px', async () => {
    await page.viewport(600, 800)
    const { container, column, visible } = await mountCompare()
    await wait(50)
    expect(visible(column('typical'))).toBe(true)
    expect(visible(column('fcs'))).toBe(false)
    const toggle = container.querySelector('[role="group"]')!
    const [typical, fcs] = [...toggle.querySelectorAll('button')]
    expect(typical!.getAttribute('aria-pressed')).toBe('true')
    fcs!.click()
    await settle(container)
    expect(visible(column('typical'))).toBe(false)
    expect(visible(column('fcs'))).toBe(true)
    expect(fcs!.getAttribute('aria-pressed')).toBe('true')
  })
})

describe('tour-shell', () => {
  const mountShell = async () => {
    const container = document.createElement('div')
    document.body.append(container)
    render(html`<tour-shell .lessons=${[stub('stub-1', 1), stub('stub-2', 2)]}></tour-shell>`, container)
    await settle(container)
    await wait(300)
    return container
  }

  it('renders one TOC link per lesson', async () => {
    const container = await mountShell()
    const links = container.querySelectorAll('nav[aria-label="Lessons"] a')
    expect([...links].map((a) => a.getAttribute('href'))).toEqual(['#stub-1', '#stub-2'])
  })

  it('deep-links to a lesson and marks it current', async () => {
    location.hash = '#stub-2'
    const container = await mountShell()
    const box = document.getElementById('stub-2')!.getBoundingClientRect()
    expect(box.top).toBeGreaterThanOrEqual(0)
    expect(box.top).toBeLessThan(window.innerHeight)
    const link = container.querySelector('nav[aria-label="Lessons"] a[href="#stub-2"]')!
    expect(link.getAttribute('aria-current')).toBe('location')
    expect(container.querySelector('nav a[href="#stub-1"]')!.hasAttribute('aria-current')).toBe(false)
  })
})

describe('tour-code', () => {
  it('marks a highlighted line with .hl once Shiki has loaded', async () => {
    const container = document.createElement('div')
    document.body.append(container)
    render(html`<tour-code .source=${'const a = 1\nconst b = 2\nconst c = 3'} .highlight=${[2]}></tour-code>`, container)
    const code = container.querySelector('tour-code')!
    await code.ready
    await settle(container)
    const lines = [...container.querySelectorAll('pre .line')]
    expect(container.querySelector('pre')!.classList.contains('shiki')).toBe(true)
    expect(lines.map((l) => l.classList.contains('hl'))).toEqual([false, true, false])
  })
})
