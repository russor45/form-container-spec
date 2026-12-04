import type { SubmitData, SubmitResult } from '@form-container-spec/lit'
import { DeniedError, ValidationError, type FakeServer } from './fake-server.ts'

/**
 * An `onSubmit` that saves to the fake server and maps its failures to SubmitResults. A crash is
 * offered as retryable; any other exception is rethrown, so the container shows its generic message.
 */
export const saveWithOutcomes =
  (server: FakeServer) =>
  async (data: SubmitData): Promise<SubmitResult | void> => {
    const outcome = server.outcome // read before the first await
    try {
      await server.save(data)
    } catch (error) {
      if (error instanceof ValidationError) return { status: 'error', errors: { fields: error.fields }, retryable: false }
      if (error instanceof DeniedError) return { status: 'blocked', reason: "Your account can't edit contacts." }
      if (error instanceof TypeError && outcome === 'crash') {
        return { status: 'error', errors: { global: ["We couldn't reach the server."] }, retryable: true }
      }
      throw error
    }
  }
