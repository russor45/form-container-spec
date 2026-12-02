/** Focus movement for positioned containers (§8.1, §10). */

const CANDIDATES =
  'a[href], area[href], button, input:not([type="hidden"]), select, textarea, summary, iframe, '
  + 'audio[controls], video[controls], [contenteditable]:not([contenteditable="false"]), [tabindex]'

/** The focused element, looking into open shadow roots. */
export function activeElement(document: Document): HTMLElement | null {
  let active = document.activeElement
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement
  return active === document.body || active === document.documentElement ? null : (active as HTMLElement | null)
}

/** Whether `node` is inside `root`, crossing shadow boundaries. */
export function contains(root: Node, node: Node | null): boolean {
  while (node) {
    if (node === root) return true
    node = node.parentNode ?? (node as ShadowRoot).host ?? null
  }
  return false
}

/** Chromium reports `tabIndex` -1 for an editing host with no `tabindex` attribute, though Tab visits it. */
const tabStop = (element: HTMLElement): boolean =>
  element.tabIndex >= 0 || (element.isContentEditable && !element.hasAttribute('tabindex'))

const available = (element: HTMLElement): boolean =>
  !element.matches(':disabled')
  && !element.closest('[inert]')
  && element.checkVisibility({ visibilityProperty: true })

function candidates(root: ParentNode): HTMLElement[] {
  const found: HTMLElement[] = []
  for (const element of root.querySelectorAll<HTMLElement>('*')) {
    if (element.matches(CANDIDATES)) found.push(element)
    if (element.shadowRoot) found.push(...candidates(element.shadowRoot))
  }
  return found
}

/** The elements inside `root` that Tab visits, in the order it visits them. */
export function tabbables(root: ParentNode, backwards = false): HTMLElement[] {
  const found = candidates(root).filter((element) => tabStop(element) && available(element))
  const order = (element: HTMLElement): number => element.tabIndex || Number.MAX_SAFE_INTEGER
  return oneStopPerRadioGroup(found, backwards).sort((a, b) => order(a) - order(b))
}

/** A radio group is one tab stop: its checked button, or the one met first in the direction of travel. */
function oneStopPerRadioGroup(elements: HTMLElement[], backwards: boolean): HTMLElement[] {
  const isRadio = (element: Element): element is HTMLInputElement =>
    element instanceof HTMLInputElement && element.type === 'radio' && element.name !== ''
  return elements.filter((element) => {
    if (!isRadio(element)) return true
    const group = elements.filter(
      (other): other is HTMLInputElement => isRadio(other) && other.name === element.name && other.form === element.form,
    )
    const stop = group.find((radio) => radio.checked) ?? group.at(backwards ? -1 : 0)
    return element === stop
  })
}

/** Where focus goes on opening: an `autofocus` element, else the first one in the content. */
export function initialFocusTarget(container: ParentNode, content: ParentNode): HTMLElement | undefined {
  const marked = [...container.querySelectorAll<HTMLElement>('[autofocus]')].find(available)
  return marked ?? tabbables(content)[0]
}

/** Makes Tab and Shift+Tab wrap within `container`. */
export function wrapTab(event: KeyboardEvent, container: HTMLElement): void {
  const backwards = event.shiftKey
  const stops = tabbables(container, backwards)
  const active = activeElement(container.ownerDocument)
  const index = active ? stops.indexOf(active) : -1

  let atEnd: boolean
  if (index >= 0) {
    atEnd = index === (backwards ? 0 : stops.length - 1)
  } else {
    // Focus is on something Tab does not visit, such as the container: look for a stop further along.
    const direction = backwards ? Node.DOCUMENT_POSITION_PRECEDING : Node.DOCUMENT_POSITION_FOLLOWING
    atEnd = !active || !stops.some((stop) => active.compareDocumentPosition(stop) & direction)
  }
  if (!atEnd) return

  event.preventDefault()
  const next = stops.at(backwards ? -1 : 0)
  if (next) next.focus()
  else container.focus()
}
