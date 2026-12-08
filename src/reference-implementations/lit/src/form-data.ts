/** Submit data and value comparison (spec §6, Submit Data; §8, Dirty Tracking). */
import type { SubmitData } from './types.js'

export type Snapshot = ReadonlyMap<string, ReadonlyArray<FormDataEntryValue>>

export function snapshot(data: FormData): Snapshot {
  const result = new Map<string, FormDataEntryValue[]>()
  for (const [name, value] of data) {
    const values = result.get(name)
    if (values) values.push(value)
    else result.set(name, [value])
  }
  return result
}

/** One key per entry name; a single entry yields its value, several yield an array. */
export function toSubmitData(data: FormData): SubmitData {
  return snapshotToData(snapshot(data))
}

/** The submit-data shape of a snapshot (spec §6, Submit Data). */
export function snapshotToData(values: Snapshot): SubmitData {
  const result: SubmitData = {}
  for (const [name, entries] of values) {
    // Defined, not assigned, so that a name such as `__proto__` becomes a key.
    Object.defineProperty(result, name, {
      value: entries.length === 1 ? entries[0] : [...entries],
      enumerable: true,
      writable: true,
      configurable: true,
    })
  }
  return result
}

/** Spec §8, the file rule: metadata, not contents; any two empty selections are equal. */
function sameFile(a: File, b: File): boolean {
  if (a.name === '' && a.size === 0 && b.name === '' && b.size === 0) return true
  return (
    a.name === b.name && a.size === b.size && a.type === b.type && a.lastModified === b.lastModified
  )
}

function sameEntry(a: FormDataEntryValue, b: FormDataEntryValue | undefined): boolean {
  if (typeof a === 'string' || typeof b === 'string' || b === undefined) return a === b
  return sameFile(a, b)
}

export function sameValues(a: Snapshot, b: Snapshot): boolean {
  if (a.size !== b.size) return false
  for (const [name, values] of a) {
    const other = b.get(name)
    if (!other || other.length !== values.length) return false
    if (!values.every((value, index) => sameEntry(value, other[index]))) return false
  }
  return true
}

// ── Supplied values (spec §6, Custom Form Values) ───────────────────────

type PlainObject = Record<string, unknown>

/** A plain object: its prototype is `Object.prototype` or `null`. */
function isPlainObject(value: unknown): value is PlainObject {
  if (value === null || typeof value !== 'object') return false
  const prototype = Object.getPrototypeOf(value) as unknown
  return prototype === Object.prototype || prototype === null
}

const sameValueZero = (a: unknown, b: unknown): boolean => a === b || (a !== a && b !== b)

/** Own enumerable keys, without those that hold `undefined`: such a key equals a missing one. */
const definedKeys = (object: PlainObject): string[] =>
  Object.keys(object).filter((key) => object[key] !== undefined)

/** Spec §8, Dirty Tracking: the default comparison of values supplied by `getValues`. */
export function structuredEqual(a: unknown, b: unknown): boolean {
  if (sameValueZero(a, b)) return true
  if (a instanceof Date && b instanceof Date) return sameValueZero(a.getTime(), b.getTime())
  if (a instanceof File && b instanceof File) return sameFile(a, b)
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && Array.from(a).every((value, index) => structuredEqual(value, b[index]))
  }
  if (isPlainObject(a) && isPlainObject(b)) {
    const keys = definedKeys(a)
    return (
      keys.length === definedKeys(b).length &&
      keys.every((key) => Object.hasOwn(b, key) && structuredEqual(a[key], b[key]))
    )
  }
  return false
}

/** A copy that later changes to `value` cannot reach: plain objects and arrays recursively. */
export function cloneValues<T>(value: T): T {
  if (Array.isArray(value)) return value.map(cloneValues) as T
  if (!isPlainObject(value)) return value
  const copy = Object.create(Object.getPrototypeOf(value) as object | null) as PlainObject
  for (const key of Object.keys(value)) {
    // Defined, not assigned, so that a key such as `__proto__` stays a key.
    Object.defineProperty(copy, key, {
      value: cloneValues(value[key]),
      enumerable: true,
      writable: true,
      configurable: true,
    })
  }
  return copy as T
}
