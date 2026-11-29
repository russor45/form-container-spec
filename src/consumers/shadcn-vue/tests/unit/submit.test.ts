import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, settle } from '../../src/lib/submit.js'

describe('settle', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('passes a result through', async () => {
    await expect(settle(Promise.resolve({ status: 'blocked', reason: 'No' })))
      .resolves.toEqual({ status: 'blocked', reason: 'No' })
  })

  it('maps an ApiError on a field to a field message', async () => {
    await expect(settle(Promise.reject(new ApiError('Taken.', 'email'))))
      .resolves.toEqual({ status: 'error', errors: { fields: { email: 'Taken.' } } })
  })

  it('maps an ApiError without a field to a global message', async () => {
    await expect(settle(Promise.reject(new ApiError('Read only.'))))
      .resolves.toEqual({ status: 'error', errors: { global: ['Read only.'] } })
  })

  it('maps an unknown failure to a connection message without its text', async () => {
    const result = await settle(Promise.reject(new TypeError('fetch failed: ECONNRESET')))
    expect(result).toEqual({
      status: 'error',
      errors: { global: ['Could not reach the server. Check your connection and try again.'] },
    })
  })

  it('returns a timeout error when the work does not settle', async () => {
    vi.useFakeTimers()
    const pending = settle(new Promise(() => {}), 50)
    await vi.advanceTimersByTimeAsync(50)
    await expect(pending).resolves.toEqual({
      status: 'error',
      errors: { global: ['The server took too long to respond. Try again.'] },
    })
  })

  it('leaves no timer running once the work has settled', async () => {
    vi.useFakeTimers()
    await settle(Promise.resolve(undefined), 50)
    expect(vi.getTimerCount()).toBe(0)
  })
})
