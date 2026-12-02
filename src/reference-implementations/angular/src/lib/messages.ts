/** The default notifications' text (§6, Result Handling). */
import type { SubmitResult } from './types'

export interface Messages {
  /** Error messages, field messages prefixed with their field. */
  errors: string[]
  blocked: string | null
  retryable: boolean
}

export function defaultMessages(result: SubmitResult, form: HTMLFormElement, failure: string): Messages | null {
  if (result.status === 'blocked') {
    return { errors: [], blocked: result.reason, retryable: false }
  }
  if (result.status !== 'error') return null
  const global = result.errors.global ?? []
  const fields = inFieldOrder(form, result.errors.fields ?? {}).map(
    ([name, message]) => `${fieldLabel(form, name)}: ${message}`,
  )
  const errors = [...global, ...fields]
  // An error with no message still has to tell the user that the submission failed (§6).
  return { errors: errors.length ? errors : [failure], blocked: null, retryable: result.retryable === true }
}

/** The field's label, the group's legend for several controls, or else the name. */
function fieldLabel(form: HTMLFormElement, name: string): string {
  const controls = [...form.elements].filter((element) => element.getAttribute('name') === name)
  const [first] = controls
  if (!first) return name
  if (controls.length > 1) {
    const group = first.closest('fieldset')
    const legend = group && controls.every((control) => group.contains(control))
      ? group.querySelector(':scope > legend')
      : null
    return text(legend) || name
  }
  // A hidden control's own `aria-label` is often just its name, so its stand-in's label comes first.
  const standIn = visibleStandIn(first)
  if (standIn) return labelOf(first, false) || labelOf(standIn) || labelOf(first) || name
  return labelOf(first) || name
}

/** `aria-labelledby`, then `aria-label` unless `withAriaLabel` is false, then the first `<label>`. */
function labelOf(control: Element, withAriaLabel = true): string {
  const labelledBy = control.getAttribute('aria-labelledby')?.split(/\s+/)
    .map((id) => text(control.ownerDocument.getElementById(id)))
    .join(' ')
    .trim()
  return labelledBy
    || (withAriaLabel ? control.getAttribute('aria-label')?.trim() : '')
    || text((control as HTMLInputElement).labels?.[0] ?? null)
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

/** Field messages in the order of their fields in the form, then those whose name has no field. */
function inFieldOrder(form: HTMLFormElement, fields: Record<string, string>): Array<[string, string]> {
  const elements = [...form.elements]
  const position = (name: string): number => elements.findIndex((element) => element.getAttribute('name') === name)
  const entries = Object.entries(fields).map(([name, message]) => ({ name, message, at: position(name) }))
  const placed = entries.filter((entry) => entry.at >= 0).sort((a, b) => a.at - b.at)
  return [...placed, ...entries.filter((entry) => entry.at < 0)].map(({ name, message }) => [name, message])
}

/** An element's text without that of the controls inside it, such as a wrapping label's `<select>`. */
function text(element: Element | null): string {
  if (!element) return ''
  const copy = element.cloneNode(true) as Element
  for (const control of copy.querySelectorAll('input, select, textarea, button')) control.remove()
  return (copy.textContent ?? '').replace(/\s+/g, ' ').trim()
}
