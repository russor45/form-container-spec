import type { FormValues } from '../types.js'

export type FormEntries = Array<[string, FormDataEntryValue]>

/** The entries `new FormData(form)` produces without a submitter (protocol §6, Submit Data). */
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

function entryEqual(a: FormDataEntryValue, b: FormDataEntryValue): boolean {
  if (typeof a === 'string' || typeof b === 'string') return a === b
  if (isEmptyFile(a) && isEmptyFile(b)) return true
  return a.name === b.name && a.size === b.size && a.type === b.type && a.lastModified === b.lastModified
}

/** Protocol §8, Dirty Tracking: same names, and equal entries in the same order for each name. */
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
