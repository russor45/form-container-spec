/** The default notifications content (spec §6, Result Handling; A-34). */
import { html, nothing } from 'lit'
import { GENERIC_ERROR_MESSAGE } from './outcome.js'
import type { SubmitResult } from './types.js'

export const RETRY_LABEL = 'Retry'

/** Text of a label, without the text of any control or option nested in it. */
function textWithoutControls(element: Element): string {
  const copy = element.cloneNode(true) as Element
  for (const control of copy.querySelectorAll('input, select, textarea, button, option, datalist, output')) {
    control.remove()
  }
  return (copy.textContent ?? '').replace(/\s+/g, ' ').trim()
}

/** `aria-labelledby`, then `aria-label` unless `withAriaLabel` is false, then the first `<label>`. */
function labelOf(control: Element, withAriaLabel = true): string {
  const ids = control.getAttribute('aria-labelledby')?.split(/\s+/).filter(Boolean) ?? []
  const root = control.getRootNode() as Document | ShadowRoot
  const referenced = ids
    .map((id) => root.getElementById(id)?.textContent?.trim())
    .filter(Boolean)
    .join(' ')
  if (referenced) return referenced
  const aria = withAriaLabel ? control.getAttribute('aria-label')?.trim() : undefined
  if (aria) return aria
  const label = (control as HTMLInputElement).labels?.[0]
  return label ? textWithoutControls(label) : ''
}

const isHidden = (element: Element): boolean => element.getAttribute('aria-hidden') === 'true'

/** Elements that can stand in for a hidden control: form controls and interactive ARIA roles. */
const STAND_INS = [
  'input', 'select', 'textarea', 'button',
  ...['button', 'combobox', 'checkbox', 'switch', 'radio', 'listbox', 'slider', 'spinbutton', 'textbox']
    .map((role) => `[role="${role}"]`),
].join(', ')

/**
 * The visible control that a hidden one submits for. Component libraries render a hidden native
 * control, named after the field, beside the control that the user operates and that the label
 * points at (VV-03).
 */
function visibleStandIn(control: Element): Element | null {
  if (!isHidden(control) || !control.parentElement) return null
  const siblings = [...control.parentElement.children]
    .filter((sibling) => sibling !== control && !isHidden(sibling) && sibling.matches(STAND_INS))
  // The nearest one before the hidden control, else the nearest one after it.
  const before = siblings.filter((sibling) => sibling.compareDocumentPosition(control) & Node.DOCUMENT_POSITION_FOLLOWING)
  return before.at(-1) ?? siblings[0] ?? null
}

/** The form's controls with this name, in tree order. */
const controlsNamed = (form: HTMLFormElement, name: string): Element[] =>
  [...form.elements].filter((element) => element.getAttribute('name') === name)

/** The field's label, or its name if no label is available. */
export function fieldLabel(form: HTMLFormElement, name: string): string {
  const controls = controlsNamed(form, name)
  const first = controls[0]
  if (!first) return name
  const isOption = first instanceof HTMLInputElement && (first.type === 'radio' || first.type === 'checkbox')
  if (isOption) {
    // Each option's label names the option; the group is named by its legend.
    const legend = first.closest('fieldset')?.querySelector(':scope > legend')
    const text = legend ? textWithoutControls(legend) : ''
    if (text) return text
    if (controls.length > 1) return name
  }
  // A hidden control's own `aria-label` is often just its name, so its stand-in's label comes first.
  const standIn = visibleStandIn(first)
  if (standIn) return labelOf(first, false) || labelOf(standIn) || labelOf(first) || name
  return labelOf(first) || name
}

/** Field messages in the order of their fields in the form, then those whose name has no field. */
function inFieldOrder(form: HTMLFormElement | null, fields: Record<string, string>): Array<[string, string]> {
  const elements = form ? [...form.elements] : []
  const position = (name: string): number => elements.findIndex((element) => element.getAttribute('name') === name)
  const entries = Object.entries(fields).map(([name, message]) => ({ name, message, at: position(name) }))
  const placed = entries.filter((entry) => entry.at >= 0).sort((a, b) => a.at - b.at)
  return [...placed, ...entries.filter((entry) => entry.at < 0)].map(({ name, message }) => [name, message])
}

export function defaultNotifications(
  result: SubmitResult | null,
  form: HTMLFormElement | null,
  retry: () => void,
): unknown {
  if (result?.status === 'blocked') return html`<p>${result.reason}</p>`
  if (result?.status !== 'error') return nothing
  const { fields = {} } = result.errors
  // An error with no message still has to tell the user that the submission failed (§6).
  const global = result.errors.global?.length || Object.keys(fields).length ? (result.errors.global ?? []) : [GENERIC_ERROR_MESSAGE]
  return html`
    ${global.map((message) => html`<p>${message}</p>`)}
    ${inFieldOrder(form, fields).map(
      ([name, message]) => html`<p>${form ? fieldLabel(form, name) : name}: ${message}</p>`,
    )}
    ${result.retryable === true
      ? // Only the user activates this (spec §6).
        html`<button type="button" @click=${retry}>${RETRY_LABEL}</button>`
      : nothing}
  `
}
