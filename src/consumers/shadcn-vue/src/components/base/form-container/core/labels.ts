import type { FormContainerLabels } from '../types.js'

export const DEFAULT_LABELS: Readonly<FormContainerLabels> = {
  title: 'Form',
  submit: 'Save',
  cancel: 'Cancel',
  close: 'Close',
  retry: 'Try again',
  genericError: 'Something went wrong. Please try again.',
}

/** Merges consumer labels over the defaults. Labels must never be empty (protocol §8.1). */
export function resolveLabels(overrides: Partial<FormContainerLabels> = {}): FormContainerLabels {
  const labels = { ...DEFAULT_LABELS }
  for (const key of Object.keys(labels) as (keyof FormContainerLabels)[]) {
    const value = overrides[key]
    if (value?.trim()) labels[key] = value
  }
  return labels
}
