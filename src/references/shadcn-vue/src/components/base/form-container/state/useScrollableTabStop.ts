import { onBeforeUnmount, onMounted, type Ref } from 'vue'
import { getTabbable } from '../core/focus.js'

/**
 * Gives a region `tabindex="0"` while it scrolls and has nothing focusable inside,
 * so keyboard users can scroll it (protocol §8.1).
 */
export function useScrollableTabStop(region: Readonly<Ref<HTMLElement | null>>): void {
  let resize: ResizeObserver | undefined
  let mutation: MutationObserver | undefined

  onMounted(() => {
    const element = region.value
    if (!element) return

    const update = (): void => {
      const scrolls = element.scrollHeight > element.clientHeight || element.scrollWidth > element.clientWidth
      if (scrolls && getTabbable(element).length === 0) element.setAttribute('tabindex', '0')
      else element.removeAttribute('tabindex')
    }
    const observeSizes = (): void => {
      resize?.disconnect()
      resize?.observe(element)
      for (const child of element.children) resize?.observe(child)
    }

    resize = new ResizeObserver(update)
    mutation = new MutationObserver(() => {
      observeSizes()
      update()
    })
    observeSizes()
    mutation.observe(element, {
      childList: true,
      subtree: true,
      characterData: true,
      // `inert` hides every control from the check above while a submission is in progress.
      attributeFilter: ['disabled', 'hidden', 'inert', 'style', 'class'],
    })
    update()
  })

  onBeforeUnmount(() => {
    resize?.disconnect()
    mutation?.disconnect()
  })
}
