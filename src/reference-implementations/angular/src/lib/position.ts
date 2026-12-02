/** The effective position (§3, §5). */
import { DestroyRef, inject, signal, DOCUMENT, type Signal } from '@angular/core'
import type { FcsPosition } from './types'

const POSITIONS: readonly string[] = ['center', 'left', 'right', 'top', 'bottom', 'inline']

const DEFAULT_MOBILE: Record<FcsPosition, FcsPosition> = {
  left: 'bottom',
  right: 'bottom',
  center: 'center',
  top: 'bottom',
  bottom: 'bottom',
  inline: 'inline',
}

export const isPosition = (value: unknown): value is FcsPosition => POSITIONS.includes(value as string)

export const mixes = (position: FcsPosition, mobilePosition: FcsPosition): boolean =>
  (position === 'inline') !== (mobilePosition === 'inline')

/** An invalid or mixed `mobilePosition` falls back to the default mapping. */
export function effectivePosition(position: FcsPosition, mobilePosition: unknown, mobile: boolean): FcsPosition {
  if (!mobile) return position
  if (isPosition(mobilePosition) && !mixes(position, mobilePosition)) return mobilePosition
  return DEFAULT_MOBILE[position]
}

/** Whether the viewport is narrower than the breakpoint. Call in an injection context. */
export function injectIsMobile(breakpoint: number): Signal<boolean> {
  const query = inject(DOCUMENT).defaultView?.matchMedia?.(`(width < ${breakpoint}px)`)
  const mobile = signal(query?.matches ?? false)
  if (query) {
    const update = (): void => mobile.set(query.matches)
    query.addEventListener('change', update)
    inject(DestroyRef).onDestroy(() => query.removeEventListener('change', update))
  }
  return mobile.asReadonly()
}
