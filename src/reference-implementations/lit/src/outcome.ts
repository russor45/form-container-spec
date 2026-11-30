/** Interpretation of what `onSubmit` returned (spec §6, Result Handling). */
import type { SubmitResult } from './types.js'

export const GENERIC_ERROR_MESSAGE = 'Something went wrong while submitting. Please try again.'

export function failure(): SubmitResult {
  return { status: 'error', errors: { global: [GENERIC_ERROR_MESSAGE] } }
}

/**
 * `undefined` and `null` are success. Any other value that is not a `SubmitResult` is treated like a
 * thrown error, so that unsaved work is never discarded by mistake (A-06).
 */
export function interpret(value: unknown): SubmitResult {
  if (value === undefined || value === null) return { status: 'success' }
  if (typeof value !== 'object') return failure()
  const result = value as { status?: unknown; errors?: unknown; reason?: unknown }
  switch (result.status) {
    case 'success':
      return value as SubmitResult
    case 'error':
      return typeof result.errors === 'object' && result.errors !== null
        ? (value as SubmitResult)
        : ({ ...(value as object), errors: {} } as SubmitResult)
    case 'blocked':
      return value as SubmitResult
    default:
      return failure()
  }
}

export function isThenable(value: unknown): value is PromiseLike<unknown> {
  return (
    (typeof value === 'object' || typeof value === 'function') &&
    value !== null &&
    typeof (value as { then?: unknown }).then === 'function'
  )
}
