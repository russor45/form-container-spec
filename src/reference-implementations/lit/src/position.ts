/** Position validation and the effective position (spec §3, §5). */
import type { Position } from './types.js'

const POSITIONS: readonly Position[] = ['center', 'left', 'right', 'top', 'bottom', 'inline']

const DEFAULT_MOBILE: Record<Position, Position> = {
  left: 'bottom',
  right: 'bottom',
  center: 'center',
  top: 'bottom',
  bottom: 'bottom',
  inline: 'inline',
}

export const DEFAULT_MOBILE_BREAKPOINT = 768

export function isPosition(value: unknown): value is Position {
  return POSITIONS.includes(value as Position)
}

export function resolvePosition(
  position: Position,
  mobilePosition: Position | undefined,
  isMobile: boolean,
): { position: Position; mixed: boolean } {
  const mixed =
    mobilePosition !== undefined && (mobilePosition === 'inline') !== (position === 'inline')
  if (!isMobile) return { position, mixed }
  const chosen = mobilePosition === undefined || mixed ? DEFAULT_MOBILE[position] : mobilePosition
  return { position: chosen, mixed }
}
