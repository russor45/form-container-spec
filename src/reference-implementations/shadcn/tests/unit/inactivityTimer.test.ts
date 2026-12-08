import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createInactivityTimer } from '../../registry/new-york-v4/ui/form-container/inactivity-timer.js'

describe('inactivityTimer', () => {
  let fire: ReturnType<typeof vi.fn<() => void>>
  let duration: number | undefined
  let timer: ReturnType<typeof createInactivityTimer>

  beforeEach(() => {
    vi.useFakeTimers()
    fire = vi.fn()
    duration = 100
    timer = createInactivityTimer(fire, () => duration)
  })

  afterEach(() => vi.useRealTimers())

  it('fires once, after the duration', () => {
    timer.restart()
    vi.advanceTimersByTime(99)
    expect(fire).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    vi.advanceTimersByTime(500)
    expect(fire).toHaveBeenCalledTimes(1)
  })

  it('restart gives the full duration again', () => {
    timer.restart()
    vi.advanceTimersByTime(60)
    timer.restart()
    vi.advanceTimersByTime(99)
    expect(fire).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(fire).toHaveBeenCalledTimes(1)
  })

  it('can be started again after it fired', () => {
    timer.restart()
    vi.advanceTimersByTime(100)
    timer.restart()
    vi.advanceTimersByTime(100)
    expect(fire).toHaveBeenCalledTimes(2)
  })

  it('stop drops a running timer', () => {
    timer.restart()
    timer.stop()
    vi.advanceTimersByTime(500)
    expect(fire).not.toHaveBeenCalled()
  })

  it.each([undefined, 0, -1, Number.NaN, Number.POSITIVE_INFINITY])('does not arm for %s', (invalid) => {
    duration = invalid
    timer.restart()
    vi.advanceTimersByTime(500)
    expect(fire).not.toHaveBeenCalled()
  })

  it('restart with an invalid duration stops a running timer', () => {
    timer.restart()
    duration = undefined
    timer.restart()
    vi.advanceTimersByTime(500)
    expect(fire).not.toHaveBeenCalled()
  })

  // `setTimeout` runs a longer delay than this at once.
  it('waits for the whole of a duration longer than one browser timeout can hold', () => {
    duration = 2 ** 31 + 100
    timer.restart()
    vi.advanceTimersByTime(2 ** 31 - 1)
    vi.advanceTimersByTime(100)
    expect(fire).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(fire).toHaveBeenCalledTimes(1)
  })

  it('stop drops a duration longer than one browser timeout, part way through', () => {
    duration = 2 ** 31 + 100
    timer.restart()
    vi.advanceTimersByTime(2 ** 31 - 1)
    timer.stop()
    vi.advanceTimersByTime(500)
    expect(fire).not.toHaveBeenCalled()
  })

  it('applies a changed duration from the next start', () => {
    timer.restart()
    duration = 400
    vi.advanceTimersByTime(100)
    expect(fire).toHaveBeenCalledTimes(1)
    timer.restart()
    vi.advanceTimersByTime(399)
    expect(fire).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(1)
    expect(fire).toHaveBeenCalledTimes(2)
  })
})
