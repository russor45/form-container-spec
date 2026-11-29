import { describe, expect, it } from 'vitest'
import { toSubmitData, valuesEqual, type FormEntries } from '../../src/components/base/form-container/core/formValues.js'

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
