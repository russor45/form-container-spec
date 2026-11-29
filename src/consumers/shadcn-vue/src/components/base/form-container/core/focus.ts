const TABBABLE = [
  'a[href]',
  'area[href]',
  'button',
  'input:not([type="hidden"])',
  'select',
  'textarea',
  'summary',
  'iframe',
  'audio[controls]',
  'video[controls]',
  '[contenteditable]:not([contenteditable="false"])',
  '[tabindex]',
].join(',')

function isFocusable(element: HTMLElement): boolean {
  if (element.matches(':disabled') || element.closest('[inert]')) return false
  return element.checkVisibility({ visibilityProperty: true })
}

/** A radio group is one tab stop: its checked button, if it has one. */
function isSkippedRadio(element: HTMLElement): boolean {
  if (!(element instanceof HTMLInputElement) || element.type !== 'radio' || element.checked) return false
  const group = element.form?.elements.namedItem(element.name)
  return group instanceof RadioNodeList && group.value !== ''
}

/** Elements inside `container` reachable with the Tab key, in DOM order. */
export function getTabbable(container: Element): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(TABBABLE)).filter(
    (element) => element.tabIndex >= 0 && isFocusable(element) && !isSkippedRadio(element),
  )
}

/** The element marked `autofocus`, if it can take focus. */
export function getAutofocusTarget(container: Element): HTMLElement | null {
  return Array.from(container.querySelectorAll<HTMLElement>('[autofocus]')).find(isFocusable) ?? null
}

/** Protocol §8.1, Accessibility: `autofocus`, else the first focusable content, else the container. */
export function getInitialFocusTarget(container: HTMLElement, contentRegion: Element | null): HTMLElement {
  return getAutofocusTarget(container) ?? (contentRegion && getTabbable(contentRegion)[0]) ?? container
}
