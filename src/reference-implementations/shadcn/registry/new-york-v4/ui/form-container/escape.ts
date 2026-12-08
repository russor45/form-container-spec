// An element with its own use for Escape, inside the container.
const INNER_DIALOG = 'dialog[open], [role="dialog"], [role="alertdialog"]'

const isInner = (element: Element): boolean =>
  element.matches(INNER_DIALOG) || (element.matches('[popover]') && element.matches(':popover-open'))

/**
 * Whether an Escape `keydown` is a close request (§8, Escape Key). `contentPrevented` is whether
 * the content called `preventDefault()` on it.
 */
export function escapeIsCloseRequest(event: KeyboardEvent, container: Element, contentPrevented: boolean): boolean {
  if (contentPrevented || event.repeat || event.isComposing) return false
  for (const node of event.composedPath()) {
    if (node === container) break
    if (node instanceof Element && isInner(node)) return false
  }
  return true
}
