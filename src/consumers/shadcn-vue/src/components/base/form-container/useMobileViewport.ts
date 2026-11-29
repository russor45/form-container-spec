import { onBeforeUnmount, onMounted, readonly, ref, watch, type Ref } from 'vue'

/**
 * Whether the viewport is narrower than `breakpoint` (protocol §5).
 * SSR-safe: reports desktop until mounted.
 */
export function useMobileViewport(breakpoint: () => number): Readonly<Ref<boolean>> {
  const isMobile = ref(false)
  let query: MediaQueryList | undefined

  const update = (): void => {
    isMobile.value = query?.matches ?? false
  }
  const stop = (): void => query?.removeEventListener('change', update)

  onMounted(() => {
    watch(
      breakpoint,
      (width) => {
        stop()
        // `max-width` is inclusive; subtract a fraction so "mobile" means strictly narrower.
        query = window.matchMedia(`(max-width: ${width - 0.02}px)`)
        query.addEventListener('change', update)
        update()
      },
      { immediate: true },
    )
  })
  onBeforeUnmount(stop)

  return readonly(isMobile)
}
