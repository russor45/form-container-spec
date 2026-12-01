/** The longest delay `setTimeout` holds. A longer one runs at once. */
const MAX_DELAY = 2_147_483_647

/** Whether `duration` is one the inactivity timer runs for: a positive finite number. */
export function isTimerDuration(duration: number | undefined): duration is number {
  return typeof duration === 'number' && Number.isFinite(duration) && duration > 0
}

/** The dirty inactivity timer (spec §8, Dirty Inactivity). The duration is read at each start. */
export class InactivityTimer {
  private timer: ReturnType<typeof setTimeout> | undefined
  private readonly duration: () => number | undefined
  private readonly fire: () => void

  constructor(duration: () => number | undefined, fire: () => void) {
    this.duration = duration
    this.fire = fire
  }

  /** Starts the timer, or restarts it with its full duration. */
  restart(): void {
    this.stop()
    const duration = this.duration()
    if (isTimerDuration(duration)) this.arm(duration)
  }

  stop(): void {
    clearTimeout(this.timer)
    this.timer = undefined
  }

  /** Waits out `remaining`, in as many timeouts as it takes. */
  private arm(remaining: number): void {
    const delay = Math.min(remaining, MAX_DELAY)
    this.timer = setTimeout(() => {
      this.timer = undefined
      if (remaining > delay) this.arm(remaining - delay)
      else this.fire()
    }, delay)
  }
}
