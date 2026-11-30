import { html } from 'lit'
import { afterEach } from 'vitest'
import { page } from 'vitest/browser'
import '../../src/index.js'
import type { CloseReason, FcsFormContainer, Slots, SubmitData, SubmitResult } from '../../src/index.js'

const mounted: Element[] = []

afterEach(async () => {
  for (const element of mounted.splice(0)) element.remove()
  document.body.replaceChildren()
  await page.viewport(1280, 800)
})

export const nameSlot: Slots = {
  content: () => html`<label>Name <input name="name" value="Ada" /></label>`,
}

export interface Harness {
  element: FcsFormContainer
  calls: Array<{ open: boolean; reason?: CloseReason }>
  submits: SubmitData[]
}

export async function mount(
  props: Partial<FcsFormContainer> = {},
  submit?: (data: SubmitData) => void | SubmitResult | Promise<void | SubmitResult>,
): Promise<Harness> {
  const element = document.createElement('fcs-form-container')
  const calls: Harness['calls'] = []
  const submits: SubmitData[] = []
  Object.assign(element, {
    position: 'center',
    open: true,
    slots: nameSlot,
    onOpenChange: (open: boolean, details?: { reason: CloseReason }) => calls.push({ open, ...details }),
    onSubmit: (data: SubmitData) => {
      submits.push(data)
      return submit?.(data)
    },
    ...props,
  })
  mounted.push(element)
  document.body.append(element)
  await element.updateComplete
  return { element, calls, submits }
}

export const $ = <T extends Element = HTMLElement>(root: Element, selector: string): T => {
  const found = root.querySelector<T>(selector)
  if (!found) throw new Error(`No element matches ${selector}`)
  return found
}

export const region = (root: Element, name: string) => $(root, `[data-fcs-region="${name}"]`)

export function type(input: HTMLInputElement, value: string): void {
  input.value = value
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

export function pending<T = void>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((r) => (resolve = r))
  return { promise, resolve }
}

export const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
