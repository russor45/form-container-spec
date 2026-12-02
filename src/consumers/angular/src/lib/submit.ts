import type { SubmitResult } from '@/components/base/form-container'

export const SUBMIT_TIMEOUT_MS = 10_000

const TIMEOUT_MESSAGE = 'The server took too long to respond. Try again.'
const UNKNOWN_MESSAGE = 'Could not reach the server. Check your connection and try again.'

/** A failure the server explained. `message` is shown to the user. */
export class ApiError extends Error {
  constructor(message: string, readonly field?: string) {
    super(message)
    this.name = 'ApiError'
  }
}

function toResult(error: unknown): SubmitResult {
  if (!(error instanceof ApiError)) return { status: 'error', errors: { global: [UNKNOWN_MESSAGE] } }
  if (error.field) return { status: 'error', errors: { fields: { [error.field]: error.message } } }
  return { status: 'error', errors: { global: [error.message] } }
}

/**
 * Turns server work into a `submitHandler` result that always settles (spec §8) and carries
 * specific messages (§6). A timeout does not cancel the work.
 */
export async function settle(
  work: Promise<void | SubmitResult>,
  timeoutMs = SUBMIT_TIMEOUT_MS,
): Promise<void | SubmitResult> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<SubmitResult>((resolve) => {
    timer = setTimeout(() => resolve({ status: 'error', errors: { global: [TIMEOUT_MESSAGE] } }), timeoutMs)
  })
  try {
    return await Promise.race([work, timeout])
  } catch (error) {
    return toResult(error)
  } finally {
    clearTimeout(timer)
  }
}
