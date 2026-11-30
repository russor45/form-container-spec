/** `onDirtyChange` delivery (spec §8, Dirty Tracking; §9, Debounced Notifications). */
export class DirtyNotifier {
  private lastNotified = false
  private timer: ReturnType<typeof setTimeout> | undefined
  private readonly delay: () => number
  private readonly emit: (isDirty: boolean) => void

  constructor(delay: () => number, emit: (isDirty: boolean) => void) {
    this.delay = delay
    this.emit = emit
  }

  /** `isDirty` now has a new value: restart the wait. */
  changed(isDirty: boolean): void {
    this.cancel()
    if (isDirty === this.lastNotified) return
    this.timer = setTimeout(() => this.send(isDirty), this.delay())
  }

  /** The baseline was recaptured: cancel, and report `false` at once if `true` was reported. */
  recaptured(): void {
    this.cancel()
    if (this.lastNotified) this.send(false)
  }

  cancel(): void {
    clearTimeout(this.timer)
    this.timer = undefined
  }

  private send(isDirty: boolean): void {
    this.lastNotified = isDirty
    this.emit(isDirty)
  }
}
