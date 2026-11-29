import { describe, expect, it } from 'vitest'
import {
  DEFAULT_MOBILE_MAP,
  POSITIONS,
  isPosition,
  resolveEffectivePosition,
} from '../../src/components/base/form-container/core/positions.js'
import { DEFAULT_LABELS, resolveLabels } from '../../src/components/base/form-container/core/labels.js'

describe('positions', () => {
  it('accepts exactly the six protocol positions', () => {
    expect([...POSITIONS].sort()).toEqual(['bottom', 'center', 'inline', 'left', 'right', 'top'])
    for (const position of POSITIONS) expect(isPosition(position)).toBe(true)
  })

  it.each(['middle', '', 'Center', undefined, null, 3])('rejects %s', (value) => {
    expect(isPosition(value)).toBe(false)
  })

  it('follows the default mobile mapping table', () => {
    expect(DEFAULT_MOBILE_MAP).toEqual({
      left: 'bottom',
      right: 'bottom',
      center: 'center',
      top: 'bottom',
      bottom: 'bottom',
      inline: 'inline',
    })
  })

  it('uses position on desktop', () => {
    expect(resolveEffectivePosition('right', 'top', false)).toEqual({ effective: 'right', issue: null })
  })

  it('uses mobilePosition on mobile', () => {
    expect(resolveEffectivePosition('right', 'top', true)).toEqual({ effective: 'top', issue: null })
  })

  it('derives the mobile position when mobilePosition is not specified', () => {
    expect(resolveEffectivePosition('left', undefined, true)).toEqual({ effective: 'bottom', issue: null })
  })

  it.each([
    ['inline', 'center'],
    ['center', 'inline'],
  ] as const)('falls back to the default mapping when %s is mixed with %s', (position, mobile) => {
    expect(resolveEffectivePosition(position, mobile, true)).toEqual({
      effective: DEFAULT_MOBILE_MAP[position],
      issue: 'mixed',
    })
    expect(resolveEffectivePosition(position, mobile, false)).toEqual({ effective: position, issue: 'mixed' })
  })

  it('ignores an invalid mobilePosition', () => {
    expect(resolveEffectivePosition('top', 'sideways', true)).toEqual({ effective: 'bottom', issue: 'invalid-mobile' })
  })
})

describe('labels', () => {
  it('has non-empty defaults, with Save, Cancel and Form', () => {
    expect(DEFAULT_LABELS).toMatchObject({ title: 'Form', submit: 'Save', cancel: 'Cancel' })
    for (const label of Object.values(DEFAULT_LABELS)) expect(label.trim()).not.toBe('')
  })

  it('merges overrides and keeps the default for blank or missing values', () => {
    expect(resolveLabels({ submit: 'Speichern', cancel: '  ', close: undefined })).toEqual({
      ...DEFAULT_LABELS,
      submit: 'Speichern',
    })
  })
})
