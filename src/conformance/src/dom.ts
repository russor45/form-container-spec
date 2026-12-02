/** DOM and timing helpers that rely only on standard browser APIs. */

export const DIALOG_SELECTOR = '[role="dialog"], [role="alertdialog"], dialog'

export const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

export const nextFrame = (): Promise<void> => new Promise((resolve) => requestAnimationFrame(() => resolve()))

/** Two frames and a task: pending renders, observers and zero-delay timers have run. */
export async function settle(): Promise<void> {
  await nextFrame()
  await nextFrame()
  await sleep(0)
}

export function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (error: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

export const isShown = (element: Element | null | undefined): boolean =>
  Boolean(element?.isConnected && element.checkVisibility({ visibilityProperty: true }))

/** The element's rectangle once finite animations have ended and it stops moving. */
export async function stableRect(element: Element): Promise<DOMRect> {
  const finite = element
    .getAnimations()
    .filter((animation) => animation.effect?.getComputedTiming().iterations !== Infinity)
  await Promise.race([Promise.allSettled(finite.map((animation) => animation.finished)), sleep(2000)])

  let previous = element.getBoundingClientRect()
  for (let frame = 0; frame < 120; frame++) {
    await nextFrame()
    const rect = element.getBoundingClientRect()
    const same = rect.x === previous.x && rect.y === previous.y
      && rect.width === previous.width && rect.height === previous.height
    if (same) return rect
    previous = rect
  }
  throw new Error('The element never stopped moving')
}

export type Anchor = 'left' | 'right' | 'top' | 'bottom' | 'center'

export const viewportSize = () => ({
  width: document.documentElement.clientWidth,
  height: document.documentElement.clientHeight,
})

export function anchored(rect: DOMRect, anchor: Anchor, viewport = viewportSize(), tolerance = 2): boolean {
  const near = (a: number, b: number): boolean => Math.abs(a - b) <= tolerance
  switch (anchor) {
    case 'left':
      return near(rect.left, 0)
    case 'right':
      return near(rect.right, viewport.width)
    case 'top':
      return near(rect.top, 0)
    case 'bottom':
      return near(rect.bottom, viewport.height)
    case 'center':
      return near(rect.left, viewport.width - rect.right) && near(rect.top, viewport.height - rect.bottom)
  }
}

export function accessibleName(element: Element): string {
  const labelledBy = element.getAttribute('aria-labelledby')
  if (labelledBy) {
    return labelledBy.split(/\s+/).map((id) => document.getElementById(id)?.textContent ?? '').join(' ').trim()
  }
  const label = element.getAttribute('aria-label')
  if (label) return label.trim()
  if (element instanceof HTMLInputElement) return element.value.trim()
  return (element.textContent ?? '').replace(/\s+/g, ' ').trim()
}

/** For two buttons given in DOM order: whether they are also seen in that order (left to right). */
export function visualOrderMatchesDom(first: Element, second: Element): boolean {
  let common: Element | null = first.parentElement
  while (common && !common.contains(second)) common = common.parentElement

  for (const button of [first, second]) {
    for (let node: Element | null = button; node; node = node.parentElement) {
      const style = getComputedStyle(node)
      if (style.order !== '0') return false
      if (style.display.includes('flex') && style.flexDirection.endsWith('-reverse')) return false
      if (node === common) break
    }
  }

  const a = first.getBoundingClientRect()
  const b = second.getBoundingClientRect()
  const sameRow = Math.abs(a.top - b.top) < Math.min(a.height, b.height) / 2
  return sameRow ? a.left < b.left : a.top < b.top
}

const NATIVELY_INTERACTIVE =
  'a[href], area[href], button, input, select, textarea, summary, iframe, audio[controls], video[controls], '
  + '[contenteditable]:not([contenteditable="false"])'

export const isNativelyInteractive = (element: Element): boolean => element.matches(NATIVELY_INTERACTIVE)

/** Elements reachable with Tab inside `root`. */
export function tabbables(root: Element): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>('*')].filter(
    (element) =>
      (element.tabIndex >= 0 || (element.isContentEditable && !element.hasAttribute('tabindex')))
      && (isNativelyInteractive(element) || element.hasAttribute('tabindex') || element.isContentEditable)
      && !element.matches(':disabled')
      && !element.closest('[inert]')
      && isShown(element),
  )
}

export function scrolls(element: Element): boolean {
  const { overflowX, overflowY } = getComputedStyle(element)
  const scrollable = (overflow: string): boolean => overflow === 'auto' || overflow === 'scroll'
  return (scrollable(overflowY) && element.scrollHeight > element.clientHeight + 1)
    || (scrollable(overflowX) && element.scrollWidth > element.clientWidth + 1)
}

export const isModalExposed = (dialog: Element): boolean =>
  dialog.getAttribute('aria-modal') === 'true'
  || (dialog instanceof HTMLDialogElement && dialog.matches(':modal'))

export const precedes = (a: Node, b: Node): boolean =>
  Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) && !a.contains(b)
