export interface InactivityTimer {
  /** Starts the timer, or restarts it with its full duration. */
  restart(): void
  stop(): void
}

/** Whether `duration` is one the inactivity timer runs for: a positive finite number. */
export function isTimerDuration(duration: number | undefined): duration is number {
  return typeof duration === 'number' && Number.isFinite(duration) && duration > 0
}

/** The longest delay `setTimeout` holds. A longer one runs at once. */
const MAX_DELAY = 2_147_483_647

/** The dirty inactivity timer (spec §8, Dirty Inactivity). The duration is read at each start. */
export function createInactivityTimer(
  fire: () => void,
  duration: () => number | undefined,
): InactivityTimer {
  let timer: ReturnType<typeof setTimeout> | undefined

  const stop = (): void => {
    clearTimeout(timer)
    timer = undefined
  }

  /** Waits out `remaining`, in as many timeouts as it takes. */
  const arm = (remaining: number): void => {
    const delay = Math.min(remaining, MAX_DELAY)
    timer = setTimeout(() => {
      timer = undefined
      if (remaining > delay) arm(remaining - delay)
      else fire()
    }, delay)
  }

  return {
    restart() {
      stop()
      const ms = duration()
      if (isTimerDuration(ms)) arm(ms)
    },
    stop,
  }
}
