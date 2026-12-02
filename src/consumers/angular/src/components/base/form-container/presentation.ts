/**
 * Where the container is shown, and its focus: a modal `<dialog>` for positioned values, a wrapper element for
 * `inline`. The surface (header, form and outer footer) moves between the two, so its elements, and the values
 * they hold, survive a change of position.
 */
import { activeElement, contains, initialFocusTarget } from './focus'

/** Open modal containers, the topmost last. */
const modals: Presentation[] = []

export interface PlacementChange {
  /** The container has just become modal. */
  becameModal: boolean
  /** Focus was in the container before the change. */
  hadFocus: boolean
}

export class Presentation {
  /** True while the surface is being moved, when the platform may dispatch events of its own. */
  moving = false

  constructor(
    readonly dialog: HTMLDialogElement,
    private readonly inline: HTMLElement,
    private readonly surface: HTMLElement,
    private readonly content: HTMLElement,
  ) {}

  get isTopmostModal(): boolean {
    return modals.at(-1) === this
  }

  /** The dialog, or the inline wrapper. */
  private get container(): HTMLElement {
    return this.surface.parentElement === this.dialog ? this.dialog : this.inline
  }

  /** The focused element, if it is the container or inside it. */
  focusInside(): HTMLElement | null {
    const active = activeElement(this.surface.ownerDocument)
    return active && (this.isContainer(active) || contains(this.surface, active)) ? active : null
  }

  isContainer(element: Element | null): boolean {
    return element === this.dialog || element === this.inline
  }

  holds(element: Element): boolean {
    return contains(this.surface, element)
  }

  contentHolds(element: Element): boolean {
    return contains(this.content, element)
  }

  /** Puts focus on the container element itself. */
  focusContainer(): void {
    const container = this.container
    if (container === this.inline) {
      // Focusable only for as long as it holds focus. A native dialog takes no `tabindex`.
      container.setAttribute('tabindex', '-1')
      container.addEventListener('blur', () => container.removeAttribute('tabindex'), { once: true })
    }
    container.focus({ preventScroll: true })
  }

  /** The opening rule: an `autofocus` element, else the first in the content, else the container. */
  focusInitial(): void {
    const target = initialFocusTarget(this.surface, this.content)
    target?.focus()
    if (!target || activeElement(this.surface.ownerDocument) !== target) this.focusContainer()
  }

  /** Shows the surface in the place its position calls for, keeping focus inside if it was there. */
  place(positioned: boolean, shown: boolean): PlacementChange | null {
    const target = positioned ? this.dialog : this.inline
    const modal = positioned && shown
    const move = this.surface.parentElement !== target
    if (!move && modal === this.dialog.open) return null

    const focused = this.focusInside()
    const becameModal = modal && !this.dialog.open
    this.moving = true
    try {
      if (becameModal) this.show()
      if (move) moveTo(target, this.surface)
      if (!modal) this.close()
      if (focused && shown) {
        if (contains(this.surface, focused)) focused.focus({ preventScroll: true })
        else this.focusContainer()
      }
    } finally {
      this.moving = false
    }
    return { becameModal, hadFocus: focused !== null }
  }

  /** Reopens a dialog that the platform closed. */
  show(): void {
    if (this.dialog.open || !this.dialog.isConnected) return
    this.dialog.showModal()
    this.forget()
    modals.push(this)
  }

  close(): void {
    this.forget()
    if (this.dialog.open) this.dialog.close()
  }

  forget(): void {
    const index = modals.indexOf(this)
    if (index >= 0) modals.splice(index, 1)
  }

  /** Resolves when the finite animations of a dialog's exit have ended. Inline has no exit transition (§8). */
  exitAnimations(): Promise<unknown> {
    if (!this.dialog.open) return Promise.resolve()
    const running = this.dialog
      .getAnimations({ subtree: true })
      .filter((animation) => animation.effect?.getComputedTiming().iterations !== Infinity)
    return Promise.allSettled(running.map((animation) => animation.finished))
  }
}

function moveTo(parent: Element, child: Element): void {
  // `moveBefore` keeps focus, popovers and frames intact where the browser has it.
  const target = parent as Element & { moveBefore?: (node: Node, before: Node | null) => void }
  if (target.moveBefore && child.isConnected) target.moveBefore(child, null)
  else parent.appendChild(child)
}
