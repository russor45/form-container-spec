import type { SubmitResult } from './types.js'

function textWithoutControls(element: Element): string {
  const copy = element.cloneNode(true) as Element
  for (const control of copy.querySelectorAll('input, select, textarea, button, output')) control.remove()
  return copy.textContent?.replace(/\s+/g, ' ').trim() ?? ''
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
  const label = control.labels?.[0]
  return (label && textWithoutControls(label)) || control.getAttribute('aria-label')?.trim() || name
}

/** The text spec §6 requires in the default notifications region. */
export function resultMessages(result: SubmitResult | null, form: HTMLFormElement | null, genericError: string): string[] {
  if (result?.status === 'blocked') return [result.reason]
  if (result?.status !== 'error') return []
  const messages = [
    ...(result.errors.global ?? []),
    ...Object.entries(result.errors.fields ?? {}).map(([name, message]) => `${fieldLabel(form, name)}: ${message}`),
  ]
  // An error with no message still has to tell the user that the submission failed (§6).
  return messages.length ? messages : [genericError]
}
