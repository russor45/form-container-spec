import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createFakeApi } from '../../src/lib/fakeApi.js'
import { ApiError } from '../../src/lib/submit.js'

describe('createFakeApi', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('answers only after its latency', async () => {
    const settled = vi.fn()
    void createFakeApi().saveSettings({}).then(settled)
    await vi.advanceTimersByTimeAsync(799)
    expect(settled).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(settled).toHaveBeenCalled()
  })

  it('rejects an email that is already registered, naming the field', async () => {
    const attempt = createFakeApi({ latencyMs: 0 }).createAccount({ email: 'taken@example.com' })
    const rejection = expect(attempt).rejects.toEqual(new ApiError('That email is already registered.', 'email'))
    await vi.advanceTimersByTimeAsync(0)
    await rejection
    await expect(attempt).rejects.toHaveProperty('field', 'email')
  })

  it('loads a record', async () => {
    const record = createFakeApi({ latencyMs: 0 }).loadRecord('1')
    await vi.advanceTimersByTimeAsync(0)
    await expect(record).resolves.toEqual({ city: 'London', notes: 'Head office' })
  })
})
