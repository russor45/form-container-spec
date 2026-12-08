import { isRef, toRaw } from 'vue'
import type { FormValues } from './types.js'

export type FormEntries = Array<[string, FormDataEntryValue]>

/** The entries `new FormData(form)` produces without a submitter (spec §6, Submit Data). */
export function collectFormValues(form: HTMLFormElement): FormEntries {
  return Array.from(new FormData(form))
}

function groupByName(entries: FormEntries): Map<string, FormDataEntryValue[]> {
  const groups = new Map<string, FormDataEntryValue[]>()
  for (const [name, value] of entries) {
    const group = groups.get(name)
    if (group) group.push(value)
    else groups.set(name, [value])
  }
  return groups
}

export function toSubmitData(entries: FormEntries): FormValues {
  // `fromEntries` defines own properties, so a control named `__proto__` stays an ordinary key.
  return Object.fromEntries(
    Array.from(groupByName(entries), ([name, values]) => [name, values.length === 1 ? values[0]! : values]),
  )
}

const isEmptyFile = (file: File): boolean => file.name === '' && file.size === 0

/** Spec §8, the file rule: metadata, not contents; any two empty selections are equal. */
function filesEqual(a: File, b: File): boolean {
  if (isEmptyFile(a) && isEmptyFile(b)) return true
  return a.name === b.name && a.size === b.size && a.type === b.type && a.lastModified === b.lastModified
}

function entryEqual(a: FormDataEntryValue, b: FormDataEntryValue): boolean {
  if (typeof a === 'string' || typeof b === 'string') return a === b
  return filesEqual(a, b)
}

/** Spec §8, Dirty Tracking: same names, and equal entries in the same order for each name. */
export function valuesEqual(a: FormEntries, b: FormEntries): boolean {
  if (a.length !== b.length) return false
  const left = groupByName(a)
  const right = groupByName(b)
  if (left.size !== right.size) return false

  for (const [name, values] of left) {
    const others = right.get(name)
    if (!others || others.length !== values.length) return false
    if (!values.every((value, index) => entryEqual(value, others[index]!))) return false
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

/** Reactive proxies and refs read as the values they hold. */
const unwrap = (value: unknown): unknown => {
  const raw = toRaw(value)
  return isRef(raw) ? unwrap(raw.value) : raw
}

const sameValueZero = (a: unknown, b: unknown): boolean => a === b || (a !== a && b !== b)

/** Own enumerable keys, without those whose value is `undefined`: such a key equals a missing one. */
const definedKeys = (object: PlainObject): string[] => Object.keys(object).filter((key) => object[key] !== undefined)

/** Spec §8, Dirty Tracking: the default comparison of values supplied by `getValues`. */
export function structuredEqual(left: unknown, right: unknown): boolean {
  const a = unwrap(left)
  const b = unwrap(right)
  if (sameValueZero(a, b)) return true
  if (a instanceof Date && b instanceof Date) return sameValueZero(a.getTime(), b.getTime())
  if (a instanceof File && b instanceof File) return filesEqual(a, b)
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && Array.from(a).every((value, index) => structuredEqual(value, b[index]))
  }
  if (isPlainObject(a) && isPlainObject(b)) {
    const keys = definedKeys(a)
    const others = definedKeys(b)
    return keys.length === others.length
      && keys.every((key) => Object.hasOwn(b, key) && structuredEqual(a[key], b[key]))
  }
  return false
}

/**
 * A copy that later changes to `value` cannot reach: plain objects and arrays are copied recursively,
 * other values are kept. Reactive proxies are unwrapped first, which `structuredClone` cannot do.
 */
export function cloneValues<T>(value: T): T {
  const raw = unwrap(value)
  if (Array.isArray(raw)) return raw.map(cloneValues) as T
  if (!isPlainObject(raw)) return raw as T
  const copy = Object.create(Object.getPrototypeOf(raw) as object | null) as PlainObject
  for (const key of Object.keys(raw)) {
    // `defineProperty`, so that a key named `__proto__` stays an ordinary key.
    Object.defineProperty(copy, key, { value: cloneValues(raw[key]), enumerable: true, writable: true, configurable: true })
  }
  return copy as T
}
