import type { Position } from '../types.js'

export const POSITIONS = ['center', 'left', 'right', 'top', 'bottom', 'inline'] as const satisfies readonly Position[]

export function isPosition(value: unknown): value is Position {
  return (POSITIONS as readonly unknown[]).includes(value)
}

/** Protocol §5, Default Mobile Mappings. */
export const DEFAULT_MOBILE_MAP: Readonly<Record<Position, Position>> = {
  left: 'bottom',
  right: 'bottom',
  center: 'center',
  top: 'bottom',
  bottom: 'bottom',
  inline: 'inline',
}

export interface ResolvedPosition {
  effective: Position
  /** Why `mobilePosition` was not used as given. */
  issue: 'invalid-mobile' | 'mixed' | null
}

/** `position` must already be valid; `mobilePosition` is untrusted. */
export function resolveEffectivePosition(
  position: Position,
  mobilePosition: unknown,
  isMobile: boolean,
): ResolvedPosition {
  let mobile = DEFAULT_MOBILE_MAP[position]
  let issue: ResolvedPosition['issue'] = null

  if (mobilePosition !== undefined) {
    if (!isPosition(mobilePosition)) issue = 'invalid-mobile'
    else if ((mobilePosition === 'inline') !== (position === 'inline')) issue = 'mixed'
    else mobile = mobilePosition
  }

  return { effective: isMobile ? mobile : position, issue }
}
