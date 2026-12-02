/** Which Escape presses are close requests (§8, Escape Key). */

const NESTED_LAYER = 'dialog, [role="dialog"], [role="alertdialog"], [popover]:popover-open'
const OPEN_AUTO_POPOVER = '[popover]:not([popover="manual"]):popover-open'

/** Whether the event comes from an open popover or a nested dialog inside `container`. */
export function fromNestedLayer(event: Event, container: Element): boolean {
  for (const target of event.composedPath()) {
    if (target === container) return false
    if (target instanceof Element && target.matches(NESTED_LAYER)) return true
  }
  return false
}

/**
 * Handles an Escape `keydown` on a container, and returns whether it is a close request. Where it is not,
 * and the platform could still close the container with it, the default is prevented.
 */
export function isEscapeCloseRequest(event: KeyboardEvent, container: Element): boolean {
  if (event.isComposing || event.repeat || event.defaultPrevented) {
    event.preventDefault()
    return false
  }
  // Left alone, so that the platform can close the popover or nested dialog.
  if (fromNestedLayer(event, container) || container.querySelector(OPEN_AUTO_POPOVER)) return false
  event.preventDefault()
  return true
}
