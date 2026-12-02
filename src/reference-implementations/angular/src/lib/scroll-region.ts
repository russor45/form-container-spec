import { afterNextRender, DestroyRef, Directive, ElementRef, inject } from '@angular/core'
import { tabbables } from './focus'

/** Puts a region in the tab sequence while it scrolls and holds nothing focusable (§8.1, Accessibility). */
@Directive({ selector: '[fcsScrollRegion]' })
export class ScrollRegion {
  private readonly element: HTMLElement = inject(ElementRef).nativeElement

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterNextRender(() => {
      const check = (): void => this.check()
      const resizes = new ResizeObserver(check)
      const mutations = new MutationObserver(check)
      resizes.observe(this.element)
      mutations.observe(this.element, { subtree: true, childList: true, characterData: true, attributes: true })
      destroyRef.onDestroy(() => {
        resizes.disconnect()
        mutations.disconnect()
      })
    })
  }

  private check(): void {
    const { element } = this
    const scrolls = element.scrollHeight > element.clientHeight + 1 || element.scrollWidth > element.clientWidth + 1
    const needed = scrolls && tabbables(element).length === 0
    // Written only on a change, because the write is itself observed.
    if (needed && element.getAttribute('tabindex') !== '0') element.setAttribute('tabindex', '0')
    else if (!needed && element.getAttribute('tabindex') === '0') element.removeAttribute('tabindex')
  }
}
