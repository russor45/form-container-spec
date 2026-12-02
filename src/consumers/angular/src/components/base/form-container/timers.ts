/** The debounced `onDirtyChange` notification and the dirty inactivity timer (§8). */

export class DirtyNotifier {
  private timer: ReturnType<typeof setTimeout> | undefined
  private lastNotified = false

  constructor(private readonly notify: (isDirty: boolean) => void) {}

  /** `isDirty` changed: notify once it has stayed unchanged for `delay` milliseconds. */
  changed(isDirty: boolean, delay: number): void {
    this.cancel()
    this.timer = setTimeout(() => this.send(isDirty), delay)
  }

  /** The baseline was recaptured: report `false` at once if `true` was last reported. */
  recaptured(): void {
    this.cancel()
    this.send(false)
  }

  cancel(): void {
    clearTimeout(this.timer)
  }

  private send(isDirty: boolean): void {
    if (isDirty === this.lastNotified) return
    this.lastNotified = isDirty
    this.notify(isDirty)
  }
}

/** The longest delay `setTimeout` holds; a longer one would run at once. */
const MAX_DELAY = 2 ** 31 - 1

export class InactivityTimer {
  private timer: ReturnType<typeof setTimeout> | undefined

  constructor(private readonly expired: () => void) {}

  /** Starts the timer, or restarts it with its full duration. */
  start(duration: number): void {
    this.stop()
    this.waitUntil(performance.now() + duration)
  }

  stop(): void {
    clearTimeout(this.timer)
  }

  /** Re-arms until the deadline has truly passed: never early, however long the duration. */
  private waitUntil(deadline: number): void {
    const remaining = Math.ceil(deadline - performance.now())
    this.timer = setTimeout(() => {
      if (performance.now() < deadline) this.waitUntil(deadline)
      else this.expired()
    }, Math.min(remaining, MAX_DELAY))
  }
}
