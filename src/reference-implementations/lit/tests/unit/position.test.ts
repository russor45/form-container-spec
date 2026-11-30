import { describe, expect, it } from 'vitest'
import { isPosition, resolvePosition } from '../../src/position.js'

describe('resolvePosition', () => {
  it('uses position on desktop', () => {
    expect(resolvePosition('left', 'top', false).position).toBe('left')
  })

  it.each([
    ['left', 'bottom'],
    ['right', 'bottom'],
    ['center', 'center'],
    ['top', 'bottom'],
    ['bottom', 'bottom'],
    ['inline', 'inline'],
  ] as const)('maps %s to %s on mobile by default', (position, mobile) => {
    expect(resolvePosition(position, undefined, true).position).toBe(mobile)
  })

  it('uses a valid mobilePosition on mobile', () => {
    expect(resolvePosition('right', 'right', true).position).toBe('right')
    expect(resolvePosition('center', 'top', true).position).toBe('top')
  })

  it('falls back to the default mapping, and reports it, for a mix', () => {
    expect(resolvePosition('inline', 'left', true)).toEqual({ position: 'inline', mixed: true })
    expect(resolvePosition('left', 'inline', true)).toEqual({ position: 'bottom', mixed: true })
    expect(resolvePosition('left', 'inline', false)).toEqual({ position: 'left', mixed: true })
  })

  it('recognises exactly the six positions', () => {
    for (const value of ['top', 'bottom', 'left', 'right', 'center', 'inline']) expect(isPosition(value)).toBe(true)
    for (const value of ['middle', 'LEFT', '', undefined, null, 3]) expect(isPosition(value)).toBe(false)
  })
})
