import { describe, expect, it } from 'vitest'
import { failure, interpret, isThenable } from '../../src/outcome.js'

describe('interpret (spec §6, Result Handling; A-06)', () => {
  it('treats undefined and null as success', () => {
    expect(interpret(undefined)).toEqual({ status: 'success' })
    expect(interpret(null)).toEqual({ status: 'success' })
  })

  it('passes the three result kinds through unchanged', () => {
    for (const result of [
      { status: 'success', data: 1 },
      { status: 'error', errors: { global: ['x'] } },
      { status: 'blocked', reason: 'y' },
    ]) {
      expect(interpret(result)).toBe(result)
    }
  })

  it('treats anything else as a failure, so that nothing is discarded by mistake', () => {
    for (const value of [true, 0, 'ok', {}, { ok: true }, { status: 200 }]) {
      expect(interpret(value)).toEqual(failure())
    }
  })

  it('gives an error result without errors an empty set', () => {
    expect(interpret({ status: 'error' })).toEqual({ status: 'error', errors: {} })
  })

  it('recognises thenables', () => {
    expect(isThenable({ then() {} })).toBe(true)
    expect(isThenable({ then: 1 })).toBe(false)
    expect(isThenable(null)).toBe(false)
  })
})
