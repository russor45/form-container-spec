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
  const result: SubmitData = {}
  for (const [name, values] of snapshot(data)) {
    // Defined, not assigned, so that a name such as `__proto__` becomes a key.
    Object.defineProperty(result, name, {
      value: values.length === 1 ? values[0] : [...values],
      enumerable: true,
      writable: true,
      configurable: true,
    })
  }
  return result
}

function sameEntry(a: FormDataEntryValue, b: FormDataEntryValue | undefined): boolean {
  if (typeof a === 'string' || typeof b === 'string' || b === undefined) return a === b
  if (a.name === '' && a.size === 0 && b.name === '' && b.size === 0) return true
  return (
    a.name === b.name && a.size === b.size && a.type === b.type && a.lastModified === b.lastModified
  )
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
