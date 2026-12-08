import { describe, expect, it } from 'vitest'
import { isProxy, reactive, ref } from 'vue'
import {
  cloneValues,
  structuredEqual,
  toSubmitData,
  valuesEqual,
  type FormEntries,
} from '../../registry/new-york-v4/ui/form-container/formValues.js'

const file = (name: string, content: string, type = 'text/plain', lastModified = 1): File =>
  new File([content], name, { type, lastModified })

describe('toSubmitData', () => {
  it('gives a single entry as a scalar', () => {
    expect(toSubmitData([['name', 'Ada']])).toEqual({ name: 'Ada' })
  })

  it('gives repeated names as an array in entry order', () => {
    expect(toSubmitData([['tag', 'b'], ['name', 'Ada'], ['tag', 'a']])).toEqual({ tag: ['b', 'a'], name: 'Ada' })
  })

  it('has no key for a name without entries', () => {
    expect(Object.keys(toSubmitData([]))).toEqual([])
  })

  it('keeps File values', () => {
    const upload = file('a.txt', 'a')
    expect(toSubmitData([['doc', upload]]).doc).toBe(upload)
  })

  it('treats __proto__ and constructor as ordinary names', () => {
    const data = toSubmitData([['__proto__', 'x'], ['constructor', 'y']])
    expect(Object.keys(data)).toEqual(['__proto__', 'constructor'])
    expect(data.constructor).toBe('y')
  })
})

describe('valuesEqual', () => {
  const equal = (a: FormEntries, b: FormEntries): boolean => valuesEqual(a, b)

  it('ignores the order of different names', () => {
    expect(equal([['a', '1'], ['b', '2']], [['b', '2'], ['a', '1']])).toBe(true)
  })

  it('compares the order of entries with the same name', () => {
    expect(equal([['a', '1'], ['a', '2']], [['a', '2'], ['a', '1']])).toBe(false)
  })

  it('differs when a name is added or removed', () => {
    expect(equal([['a', '1']], [['a', '1'], ['b', '']])).toBe(false)
    expect(equal([['a', '1'], ['b', '']], [['a', '1']])).toBe(false)
  })

  it('differs when the number of entries for a name changes', () => {
    expect(equal([['a', '1']], [['a', '1'], ['a', '1']])).toBe(false)
  })

  it('requires identical strings', () => {
    expect(equal([['a', 'x']], [['a', 'x ']])).toBe(false)
  })

  it('treats files with the same name, size, type and last-modified time as equal', () => {
    expect(equal([['f', file('a', 'xx')]], [['f', file('a', 'yy')]])).toBe(true)
  })

  it.each([
    ['name', file('b', 'xx')],
    ['size', file('a', 'x')],
    ['type', file('a', 'xx', 'image/png')],
    ['lastModified', file('a', 'xx', 'text/plain', 2)],
  ])('treats files with a different %s as different', (_, other) => {
    expect(equal([['f', file('a', 'xx')]], [['f', other]])).toBe(false)
  })

  it('treats any two empty file selections as equal', () => {
    expect(equal([['f', file('', '', 'application/octet-stream', 1)]], [['f', file('', '', '', 99)]])).toBe(true)
  })

  it('does not equate a string with a file', () => {
    expect(equal([['f', '']], [['f', file('', '')]])).toBe(false)
  })
})

describe('structuredEqual (spec §8, supplied values)', () => {
  it('compares primitives with SameValueZero', () => {
    expect(structuredEqual('a', 'a')).toBe(true)
    expect(structuredEqual(Number.NaN, Number.NaN)).toBe(true)
    expect(structuredEqual(0, -0)).toBe(true)
    expect(structuredEqual(1, '1')).toBe(false)
    expect(structuredEqual(null, undefined)).toBe(false)
  })

  it('compares dates by time value', () => {
    expect(structuredEqual(new Date(5), new Date(5))).toBe(true)
    expect(structuredEqual(new Date(5), new Date(6))).toBe(false)
    expect(structuredEqual(new Date(5), 5)).toBe(false)
  })

  it('compares files with the file rule', () => {
    expect(structuredEqual(file('a', 'xx'), file('a', 'yy'))).toBe(true)
    expect(structuredEqual(file('a', 'xx'), file('b', 'xx'))).toBe(false)
    expect(structuredEqual(file('', '', 'a', 1), file('', '', 'b', 2))).toBe(true)
  })

  it('compares arrays element by element, in order', () => {
    expect(structuredEqual([1, [2, 3]], [1, [2, 3]])).toBe(true)
    expect(structuredEqual([1, 2], [2, 1])).toBe(false)
    expect(structuredEqual([1], [1, 1])).toBe(false)
  })

  it('compares plain objects by own enumerable keys', () => {
    expect(structuredEqual({ a: 1, b: { c: [1] } }, { b: { c: [1] }, a: 1 })).toBe(true)
    expect(structuredEqual({ a: 1 }, { a: 2 })).toBe(false)
    expect(structuredEqual({ a: 1 }, { a: 1, b: 2 })).toBe(false)
    expect(structuredEqual(Object.create(null), {})).toBe(true)
  })

  it('treats an undefined key as missing', () => {
    expect(structuredEqual({ a: 1, b: undefined }, { a: 1 })).toBe(true)
    expect(structuredEqual({ a: 1 }, { a: 1, b: undefined })).toBe(true)
  })

  it('does not equate different kinds', () => {
    expect(structuredEqual([], {})).toBe(false)
    expect(structuredEqual({ 0: 'a' }, ['a'])).toBe(false)
  })

  it('compares anything else by identity', () => {
    const map = new Map()
    expect(structuredEqual(map, map)).toBe(true)
    expect(structuredEqual(new Map(), new Map())).toBe(false)
    class Point { constructor(public x: number) {} }
    expect(structuredEqual(new Point(1), new Point(1))).toBe(false)
  })

  it('sees through reactive proxies', () => {
    const state = reactive({ tags: ['a'], meta: { at: new Date(1) } })
    expect(structuredEqual(state, { tags: ['a'], meta: { at: new Date(1) } })).toBe(true)
  })
})

describe('cloneValues', () => {
  it('copies plain objects and arrays recursively', () => {
    const original = { tags: ['a'], meta: { owner: 'Ada' } }
    const copy = cloneValues(original)
    expect(copy).toEqual(original)
    original.tags.push('b')
    original.meta.owner = 'Grace'
    expect(copy).toEqual({ tags: ['a'], meta: { owner: 'Ada' } })
  })

  it('keeps other values as they are', () => {
    const at = new Date(1)
    const upload = file('a', 'x')
    const copy = cloneValues({ at, upload })
    expect(copy.at).toBe(at)
    expect(copy.upload).toBe(upload)
  })

  it('unwraps reactive proxies and refs', () => {
    const state = reactive({ tags: ['a'], nested: { count: 1 } })
    const copy = cloneValues(state)
    expect(isProxy(copy)).toBe(false)
    expect(isProxy(copy.tags)).toBe(false)
    state.tags.push('b')
    expect(copy.tags).toEqual(['a'])
    expect(cloneValues({ value: ref(3) })).toEqual({ value: 3 })
  })

  it('keeps __proto__ as an ordinary key', () => {
    const original = JSON.parse('{"__proto__": {"x": 1}}') as Record<string, unknown>
    const copy = cloneValues(original)
    expect(Object.keys(copy)).toEqual(['__proto__'])
    expect(Object.getPrototypeOf(copy)).toBe(Object.prototype)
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
