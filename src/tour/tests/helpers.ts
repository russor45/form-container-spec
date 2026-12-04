import axe from 'axe-core'
import { html, render } from 'lit'
import { afterEach, expect } from 'vitest'
import { page } from 'vitest/browser'
import '../src/styles/tokens.css'
import '../src/styles/tour.css'
import '../src/styles/fcs-theme.css'
import '@form-container-spec/lit'
import type { FcsFormContainer } from '@form-container-spec/lit'
import '../src/components/index.ts'
import type { TourLesson } from '../src/components/tour-lesson.ts'
import { FakeServer } from '../src/lib/fake-server.ts'
import type { Lesson } from '../src/lib/lesson.ts'

afterEach(async () => {
  document.body.replaceChildren()
  history.replaceState(null, '', location.pathname + location.search)
  await page.viewport(1280, 800)
})

export const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Renders one lesson as the page would, and returns its section and server. */
export async function mountLesson(lesson: Lesson): Promise<{ root: HTMLElement; server: FakeServer; host: TourLesson }> {
  const server = new FakeServer()
  const container = document.createElement('div')
  document.body.append(container)
  render(html`<tour-lesson .lesson=${lesson} .server=${server}></tour-lesson>`, container)
  const host = container.querySelector('tour-lesson')!
  await host.updateComplete
  await settle(host)
  const root = host.querySelector<HTMLElement>(`section#${lesson.slug}`)!
  return { root, server, host }
}

/** Waits for every Lit element below `root` to finish rendering. */
export async function settle(root: Element = document.body): Promise<void> {
  for (let round = 0; round < 3; round++) {
    const pending = [...root.querySelectorAll('*')]
      .map((el) => (el as { updateComplete?: Promise<unknown> }).updateComplete)
      .filter(Boolean)
    await Promise.all(pending)
    await wait(0)
  }
}

export const fcsIn = (root: Element, index = 0): FcsFormContainer => {
  const found = root.querySelectorAll<FcsFormContainer>('[data-demo="fcs"] fcs-form-container')[index]
  if (!found) throw new Error('No FCS demo in this lesson')
  return found
}

export const demoRoot = (root: Element, which: 'typical' | 'fcs'): HTMLElement => {
  const found = root.querySelector<HTMLElement>(`[data-demo="${which}"]`)
  if (!found) throw new Error(`No ${which} demo`)
  return found
}

/** Clicks the demo's open button, and waits for the container to render. */
export async function openDemo(root: Element, which: 'typical' | 'fcs'): Promise<HTMLElement> {
  const demo = demoRoot(root, which)
  demo.querySelector<HTMLButtonElement>('[data-open]')!.click()
  await settle(demo)
  await wait(30)
  // Let entry transitions finish, so that colours (axe) and positions are final.
  const containers = demo.querySelectorAll<HTMLElement>('dialog[open], [data-fcs-container]')
  await Promise.allSettled([...containers].flatMap((c) => c.getAnimations().map((a) => a.finished)))
  return demo
}

export function byText<T extends HTMLElement = HTMLButtonElement>(root: Element, selector: string, text: string | RegExp): T {
  const found = [...root.querySelectorAll<T>(selector)].find((el) =>
    typeof text === 'string' ? el.textContent?.trim() === text : text.test(el.textContent ?? ''),
  )
  if (!found) throw new Error(`No ${selector} with text ${String(text)}`)
  return found
}

export function typeInto(input: HTMLInputElement | HTMLTextAreaElement, value: string): void {
  input.value = value
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

export async function expectNoAxeViolations(el: Element): Promise<void> {
  const result = await axe.run(el, { resultTypes: ['violations'] })
  const summary = result.violations.map(
    (v) => `${v.id}: ${v.help}\n  ${v.nodes.map((n) => n.target.join(' ')).join('\n  ')}`,
  )
  expect(summary, summary.join('\n')).toEqual([])
}

/** Resolves on the container's `fcs-close-complete`, or fails after `withinMs`. */
export const closeComplete = (el: Element, withinMs = 3000) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`no fcs-close-complete within ${withinMs} ms`)), withinMs)
    el.addEventListener('fcs-close-complete', () => (clearTimeout(timer), resolve()), { once: true })
  })
