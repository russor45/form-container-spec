import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createDirtyNotifier } from '../../registry/new-york-v4/ui/form-container/dirty-notifier.js'

describe('dirtyNotifier', () => {
  let notify: ReturnType<typeof vi.fn<(isDirty: boolean) => void>>
  let notifier: ReturnType<typeof createDirtyNotifier>

  beforeEach(() => {
    vi.useFakeTimers()
    notify = vi.fn()
    notifier = createDirtyNotifier(notify, () => 100)
  })

  afterEach(() => vi.useRealTimers())

  it('notifies once the value has stayed unchanged for debounceMs', () => {
    notifier.update(true)
    vi.advanceTimersByTime(99)
    expect(notify).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(notify.mock.calls).toEqual([[true]])
  })

  it('does not restart the delay for repeated observations of the same value', () => {
    notifier.update(true)
    vi.advanceTimersByTime(60)
    notifier.update(true)
    vi.advanceTimersByTime(40)
    expect(notify.mock.calls).toEqual([[true]])
  })

  it('restarts the delay when the value changes', () => {
    notifier.update(true)
    vi.advanceTimersByTime(60)
    notifier.update(false)
    notifier.update(true)
    vi.advanceTimersByTime(99)
    expect(notify).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(notify.mock.calls).toEqual([[true]])
  })

  it('never repeats the last notified value, which starts as false', () => {
    notifier.update(false)
    vi.advanceTimersByTime(500)
    notifier.update(true)
    vi.advanceTimersByTime(100)
    notifier.update(false)
    notifier.update(true)
    vi.advanceTimersByTime(500)
    expect(notify.mock.calls).toEqual([[true]])
  })

  it('on recapture cancels a pending notification', () => {
    notifier.update(true)
    notifier.recapture()
    vi.advanceTimersByTime(500)
    expect(notify).not.toHaveBeenCalled()
  })

  it('on recapture notifies false immediately if true was last notified', () => {
    notifier.update(true)
    vi.advanceTimersByTime(100)
    notifier.recapture()
    expect(notify.mock.calls).toEqual([[true], [false]])
  })

  it('tracks a new change after a recapture', () => {
    notifier.update(true)
    notifier.recapture()
    notifier.update(true)
    vi.advanceTimersByTime(100)
    expect(notify.mock.calls).toEqual([[true]])
  })

  it('cancel drops the pending notification', () => {
    notifier.update(true)
    notifier.cancel()
    vi.advanceTimersByTime(500)
    expect(notify).not.toHaveBeenCalled()
  })
})
