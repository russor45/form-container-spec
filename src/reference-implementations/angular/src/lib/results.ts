/** Interpretation of what `submitHandler` returns (§6, Result Handling). */
import type { SubmitResult } from './types'

export const isThenable = (value: unknown): value is PromiseLike<unknown> =>
  value !== null
  && (typeof value === 'object' || typeof value === 'function')
  && typeof (value as { then?: unknown }).then === 'function'

/** The result a settled outcome stands for, or `undefined` if it is not recognised. */
export function interpretOutcome(outcome: unknown): SubmitResult | undefined {
  if (outcome === undefined || outcome === null) return { status: 'success' }
  if (typeof outcome !== 'object') return undefined
  const result = outcome as SubmitResult
  switch (result.status) {
    case 'success':
    case 'blocked':
      return result
    case 'error':
      return result.errors ? result : { ...result, errors: {} }
    default:
      return undefined
  }
}
