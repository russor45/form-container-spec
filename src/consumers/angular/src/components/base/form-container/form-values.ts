/** Submit data (§6) and the value comparison behind dirty tracking (§8). */
import type { SubmitData } from './types'

/** Each entry name with its values in entry order. */
export type FormSnapshot = ReadonlyMap<string, readonly FormDataEntryValue[]>

export function snapshot(form: HTMLFormElement): FormSnapshot {
  const values = new Map<string, FormDataEntryValue[]>()
  for (const [name, value] of new FormData(form)) {
    const entries = values.get(name)
    if (entries) entries.push(value)
    else values.set(name, [value])
  }
  return values
}

/** One entry yields its value, two or more an array. `Object.fromEntries` keeps names like `__proto__`. */
export function submitData(form: HTMLFormElement): SubmitData {
  return Object.fromEntries(
    [...snapshot(form)].map(([name, values]) => [name, values.length === 1 ? values[0] : [...values]]),
  )
}

export function sameValues(a: FormSnapshot, b: FormSnapshot): boolean {
  if (a.size !== b.size) return false
  for (const [name, values] of a) {
    const others = b.get(name)
    if (!others || others.length !== values.length) return false
    if (!values.every((value, index) => sameEntry(value, others[index]!))) return false
  }
  return true
}

function sameEntry(a: FormDataEntryValue, b: FormDataEntryValue): boolean {
  if (typeof a === 'string' || typeof b === 'string') return a === b
  // A file input without a selection: its stand-in file is stamped with the current time.
  if (isNoFile(a) && isNoFile(b)) return true
  return a.name === b.name && a.size === b.size && a.type === b.type && a.lastModified === b.lastModified
}

const isNoFile = (file: File): boolean => file.name === '' && file.size === 0
