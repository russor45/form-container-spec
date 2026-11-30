/** Focus lookup across the flat tree, so custom elements with shadow roots are included. */

export function activeElement(): HTMLElement | null {
  let active = document.activeElement
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement
  return active instanceof HTMLElement && active !== document.body ? active : null
}

function parentOf(node: Node): Node | null {
  if (node instanceof Element && node.assignedSlot) return node.assignedSlot
  return node.parentNode ?? (node instanceof ShadowRoot ? node.host : null)
}

export function contains(root: Node, node: Node | null): boolean {
  for (let current = node; current; current = parentOf(current)) {
    if (current === root) return true
  }
  return false
}

/** Descendant elements in flat-tree order. */
export function* elementsIn(root: Element | ShadowRoot): Generator<HTMLElement> {
  for (const child of root.children) yield* flatten(child)
}

function* flatten(element: Element): Generator<HTMLElement> {
  if (element instanceof HTMLElement) yield element
  if (element.shadowRoot) {
    yield* elementsIn(element.shadowRoot)
  } else if (element instanceof HTMLSlotElement && element.assignedElements().length) {
    for (const assigned of element.assignedElements({ flatten: true })) yield* flatten(assigned)
  } else {
    yield* elementsIn(element)
  }
}

function isInert(element: Node): boolean {
  for (let current: Node | null = element; current; current = parentOf(current)) {
    if (current instanceof HTMLElement && current.inert) return true
  }
  return false
}

/** Whether `element` can take focus now. */
export function isFocusable(element: HTMLElement): boolean {
  const explicit = element.hasAttribute('tabindex')
  const editable = element.isContentEditable && element.parentElement?.isContentEditable !== true
  if (!explicit && !editable) {
    if (element.tabIndex < 0) return false
    if (element.matches('a:not([href]), area:not([href])')) return false
  }
  if (element.shadowRoot?.delegatesFocus) return false
  if (element.matches(':disabled') || isInert(element)) return false
  return element.checkVisibility({ visibilityProperty: true })
}

function isTabbable(element: HTMLElement): boolean {
  if (element.hasAttribute('tabindex') && element.tabIndex < 0) return false
  return isFocusable(element)
}

/** Elements reached by sequential navigation, in document order. */
export function tabbables(root: HTMLElement): HTMLElement[] {
  const all = [...elementsIn(root)].filter(isTabbable)
  // A radio group is one tab stop: its checked button, if it has one.
  return all.filter((element) => {
    if (!(element instanceof HTMLInputElement) || element.type !== 'radio' || !element.name) return true
    const checked = all.find(
      (other) =>
        other instanceof HTMLInputElement &&
        other.type === 'radio' &&
        other.name === element.name &&
        other.form === element.form &&
        other.checked,
    )
    return !checked || checked === element
  })
}

/** §8.1: the `autofocus` element, else the first tabbable element of the content region. */
export function initialFocusTarget(container: HTMLElement, content: HTMLElement | null): HTMLElement | null {
  for (const element of elementsIn(container)) {
    if (element.hasAttribute('autofocus') && isFocusable(element)) return element
  }
  return (content && tabbables(content)[0]) ?? null
}
