import { useCallback, useSyncExternalStore } from 'react'

// `max-width` is inclusive; subtract a fraction so "mobile" means strictly narrower.
const query = (breakpoint: number): string => `(max-width: ${breakpoint - 0.02}px)`

/**
 * Whether the viewport is narrower than `breakpoint` (protocol §5).
 * SSR-safe: reports desktop on the server and while hydrating.
 */
export function useMobileViewport(breakpoint: number): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query(breakpoint))
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    [breakpoint],
  )
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query(breakpoint)).matches,
    () => false,
  )
}
