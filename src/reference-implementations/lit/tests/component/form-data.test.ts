import { describe, expect, it } from 'vitest'
import { cloneValues, snapshot, sameValues, structuredEqual, toSubmitData } from '../../src/form-data.js'

function data(...entries: Array<[string, string | File]>): FormData {
  const result = new FormData()
  for (const [name, value] of entries) result.append(name, value)
  return result
}

describe('toSubmitData', () => {
  it('shapes values by entry count, not by control', () => {
    const result = toSubmitData(data(['one', 'a'], ['two', 'b'], ['two', 'c']))
    expect(result).toEqual({ one: 'a', two: ['b', 'c'] })
    expect('none' in result).toBe(false)
  })

  it('keeps names that collide with Object members', () => {
    const result = toSubmitData(data(['__proto__', 'a'], ['constructor', 'b']))
    expect(Object.keys(result)).toEqual(['__proto__', 'constructor'])
    expect(result['constructor']).toBe('b')
  })
})

describe('sameValues', () => {
  const same = (a: FormData, b: FormData) => sameValues(snapshot(a), snapshot(b))

  it('compares names and the order of entries per name, ignoring order between names', () => {
    expect(same(data(['a', '1'], ['b', '2']), data(['b', '2'], ['a', '1']))).toBe(true)
    expect(same(data(['a', '1'], ['a', '2']), data(['a', '2'], ['a', '1']))).toBe(false)
    expect(same(data(['a', '1']), data(['a', '1'], ['b', ''])).valueOf()).toBe(false)
    expect(same(data(['a', '1']), data(['b', '1']))).toBe(false)
  })

  it('compares files by name, size, type and last-modified time', () => {
    const file = (over: Partial<{ body: string; name: string; type: string; time: number }> = {}) => {
      const { body = 'xx', name = 'f.txt', type = 'text/plain', time = 1 } = over
      return data(['f', new File([body], name, { type, lastModified: time })])
    }
    expect(same(file(), file({ body: 'yy' }))).toBe(true)
    expect(same(file(), file({ body: 'y' }))).toBe(false)
    expect(same(file(), file({ name: 'g.txt' }))).toBe(false)
    expect(same(file(), file({ type: 'text/csv' }))).toBe(false)
    expect(same(file(), file({ time: 2 }))).toBe(false)
  })

  it('treats all empty selections as equal, and a file as unlike a string', () => {
    const empty = (time: number) => data(['f', new File([], '', { lastModified: time })])
    expect(same(empty(1), empty(2))).toBe(true)
    expect(same(empty(1), data(['f', '']))).toBe(false)
  })
})

describe('structuredEqual (spec §8, supplied values)', () => {
  const file = (name: string, body = 'xx', time = 1) => new File([body], name, { type: 'text/plain', lastModified: time })

  it('compares primitives with SameValueZero, dates by time and files by metadata', () => {
    expect(structuredEqual(Number.NaN, Number.NaN)).toBe(true)
    expect(structuredEqual(0, -0)).toBe(true)
    expect(structuredEqual(1, '1')).toBe(false)
    expect(structuredEqual(new Date(5), new Date(5))).toBe(true)
    expect(structuredEqual(new Date(5), new Date(6))).toBe(false)
    expect(structuredEqual(file('a'), file('a', 'yy'))).toBe(true)
    expect(structuredEqual(file('a'), file('b'))).toBe(false)
  })

  it('compares arrays in order and plain objects key by key', () => {
    expect(structuredEqual({ a: [1, { b: 2 }] }, { a: [1, { b: 2 }] })).toBe(true)
    expect(structuredEqual([1, 2], [2, 1])).toBe(false)
    expect(structuredEqual({ a: 1 }, { a: 1, b: 2 })).toBe(false)
    expect(structuredEqual([], {})).toBe(false)
  })

  it('treats an undefined key as missing', () => {
    expect(structuredEqual({ a: 1, b: undefined }, { a: 1 })).toBe(true)
  })

  it('compares anything else by identity', () => {
    expect(structuredEqual(new Map(), new Map())).toBe(false)
  })
})

describe('cloneValues', () => {
  it('copies plain objects and arrays, keeping other values', () => {
    const at = new Date(1)
    const original = { tags: ['a'], meta: { at } }
    const copy = cloneValues(original)
    original.tags.push('b')
    expect(copy.tags).toEqual(['a'])
    expect(copy.meta.at).toBe(at)
  })

  it('keeps __proto__ as an ordinary key', () => {
    const copy = cloneValues(JSON.parse('{"__proto__": {"x": 1}}') as Record<string, unknown>)
    expect(Object.keys(copy)).toEqual(['__proto__'])
  })
})

describe('structuredEqual with sparse arrays', () => {
  it('reads a hole as undefined, so filling one is a change', () => {
    expect(structuredEqual(new Array(2), ['1', '2'])).toBe(false)
    expect(structuredEqual(['1', '2'], new Array(2))).toBe(false)
    expect(structuredEqual(cloneValues(new Array(2)), ['1', undefined])).toBe(false)
    expect(structuredEqual(new Array(2), [undefined, undefined])).toBe(true)
  })
})
