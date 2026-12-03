import type { SubmitResult } from './types.js'

/** Elements that can stand in for a hidden control: form controls and interactive ARIA roles. */
const CONTROLS = [
  'input', 'select', 'textarea', 'button',
  ...['button', 'combobox', 'checkbox', 'switch', 'radio', 'listbox', 'slider', 'spinbutton', 'textbox']
    .map((role) => `[role="${role}"]`),
].join(', ')

function textWithoutControls(element: Element): string {
  const copy = element.cloneNode(true) as Element
  for (const control of copy.querySelectorAll('input, select, textarea, button, output')) control.remove()
  return copy.textContent?.replace(/\s+/g, ' ').trim() ?? ''
}

const isHidden = (element: Element): boolean => element.getAttribute('aria-hidden') === 'true'

/** The text of the element's first `<label>`, if it has one. */
function labelText(element: Element): string {
  const label = (element as HTMLInputElement).labels?.[0]
  return label ? textWithoutControls(label) : ''
}

/**
 * The visible control that a hidden one submits for. Component libraries such as reka-ui render a
 * hidden native control, named after the field, beside the control that the user operates and
 * that the `<label for>` points at.
 */
function visibleStandIn(control: Element): Element | null {
  if (!isHidden(control) || !control.parentElement) return null
  const siblings = Array.from(control.parentElement.children)
    .filter((sibling) => sibling !== control && !isHidden(sibling) && sibling.matches(CONTROLS))
  // The nearest one before the hidden control, else the nearest one after it.
  const before = siblings.filter((sibling) => sibling.compareDocumentPosition(control) & Node.DOCUMENT_POSITION_FOLLOWING)
  return before.at(-1) ?? siblings[0] ?? null
}

/** The element that stands for a field: the first control with that name, or `null`. */
function fieldElement(form: HTMLFormElement | null, name: string): Element | null {
  const item = form?.elements.namedItem(name)
  if (!item) return null
  return item instanceof RadioNodeList ? (item[0] as Element) : (item as Element)
}

/** A field's user-visible name: its label, or the control name when there is none. */
function fieldLabel(form: HTMLFormElement | null, name: string): string {
  const item = form?.elements.namedItem(name)
  if (!item) return name

  if (item instanceof RadioNodeList) {
    // One option's label would misname the group; only the group's legend names it.
    const legend = (item[0] as Element).closest('fieldset')?.querySelector(':scope > legend')
    return (legend && textWithoutControls(legend)) || name
  }

  const control = item as HTMLInputElement
  // A hidden control's own `aria-label` is often just its name, so its stand-in's label comes first.
  const standIn = visibleStandIn(control)
  return labelText(control)
    || (standIn && (labelText(standIn) || standIn.getAttribute('aria-label')?.trim()))
    || control.getAttribute('aria-label')?.trim()
    || name
}

/** Field errors in the order of their fields in the form, then those whose name has no field. */
function inFieldOrder(form: HTMLFormElement | null, fields: Record<string, string>): Array<[string, string]> {
  const entries = Object.entries(fields).map(([name, message]) => ({ name, message, element: fieldElement(form, name) }))
  const placed = entries.filter((entry) => entry.element)
  placed.sort((a, b) => (a.element!.compareDocumentPosition(b.element!) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
  return [...placed, ...entries.filter((entry) => !entry.element)].map(({ name, message }) => [name, message])
}

/** The text spec §6 requires in the default notifications region. */
export function resultMessages(result: SubmitResult | null, form: HTMLFormElement | null, genericError: string): string[] {
  if (result?.status === 'blocked') return [result.reason]
  if (result?.status !== 'error') return []
  const messages = [
    ...(result.errors.global ?? []),
    ...inFieldOrder(form, result.errors.fields ?? {}).map(([name, message]) => `${fieldLabel(form, name)}: ${message}`),
  ]
  // An error with no message still has to tell the user that the submission failed (§6).
  return messages.length ? messages : [genericError]
}
