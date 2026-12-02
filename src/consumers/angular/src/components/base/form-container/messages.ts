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
  const fields = Object.entries(result.errors.fields ?? {}).map(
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
  const labelledBy = first.getAttribute('aria-labelledby')?.split(/\s+/)
    .map((id) => text(form.ownerDocument.getElementById(id)))
    .join(' ')
    .trim()
  return labelledBy
    || first.getAttribute('aria-label')?.trim()
    || text((first as HTMLInputElement).labels?.[0] ?? null)
    || name
}

/** An element's text without that of the controls inside it, such as a wrapping label's `<select>`. */
function text(element: Element | null): string {
  if (!element) return ''
  const copy = element.cloneNode(true) as Element
  for (const control of copy.querySelectorAll('input, select, textarea, button')) control.remove()
  return (copy.textContent ?? '').replace(/\s+/g, ' ').trim()
}
