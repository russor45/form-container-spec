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

function labelOf(control: Element): string {
  const ids = control.getAttribute('aria-labelledby')?.split(/\s+/).filter(Boolean) ?? []
  const root = control.getRootNode() as Document | ShadowRoot
  const referenced = ids
    .map((id) => root.getElementById(id)?.textContent?.trim())
    .filter(Boolean)
    .join(' ')
  if (referenced) return referenced
  const aria = control.getAttribute('aria-label')?.trim()
  if (aria) return aria
  const label = (control as HTMLInputElement).labels?.[0]
  return label ? textWithoutControls(label) : ''
}

/** The field's label, or its name if no label is available. */
export function fieldLabel(form: HTMLFormElement, name: string): string {
  const controls = [...form.elements].filter((element) => element.getAttribute('name') === name)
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
  return labelOf(first) || name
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
    ${Object.entries(fields).map(
      ([name, message]) => html`<p>${form ? fieldLabel(form, name) : name}: ${message}</p>`,
    )}
    ${result.retryable === true
      ? // Only the user activates this (spec §6).
        html`<button type="button" @click=${retry}>${RETRY_LABEL}</button>`
      : nothing}
  `
}
