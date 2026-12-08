/**
 * The container lifecycle of spec §8, free of any framework or DOM dependency. Numbers in comments
 * are rows of the §8 transition table. State is always updated before a callback runs, so callbacks
 * may call back into the machine.
 */
import { DirtyNotifier } from './dirty-notifier.js'
import { InactivityTimer, isTimerDuration } from './inactivity-timer.js'
import { failure, interpret, isThenable } from './outcome.js'
import type { CloseReason, RequestReason, SubmitDetails, SubmitResult } from './types.js'

export type MachineState = 'closed' | 'idle' | 'submitting' | 'confirmingClose' | 'closing'

export interface MachineHost {
  // Consumer inputs, read when needed.
  preventCloseWhenDirty(): boolean
  closeOnSuccess(): boolean
  debounceMs(): number
  hasCloseStart(): boolean
  dirtyInactivityMs(): number | undefined
  hasDirtyInactivity(): boolean
  // Consumer callbacks.
  callCloseStart(reason: RequestReason): unknown
  collectData(): unknown
  callSubmit(data: unknown, details: SubmitDetails): unknown
  requestOpenChange(reason: CloseReason): void
  notifyDirty(isDirty: boolean): void
  notifyDirtyInactivity(): void
  // Form values.
  /** `false` when the values could not be read, which leaves the baseline as it was. */
  captureBaseline(): boolean
  computeDirty(): boolean
  // Rendering.
  /** Runs `task` once pending renders are applied. */
  afterRender(task: () => void): void
  /** #1 / #13: render content, apply the position, and move focus once rendered. */
  opening(): void
  /** #14 is about to apply: discard the content, and see to focus if it goes with it. */
  restarting(): void
  /** #11: start the exit transition; call `exitFinished()` when it completes. */
  beginExit(): void
  /** #12 */
  closed(): void
  /** Some state changed. */
  changed(): void
}

export class ContainerMachine {
  private current: MachineState = 'closed'
  private submitting = false
  private result: SubmitResult | null = null
  private dirty = false

  /** Counts openings and restarts; work scheduled during one is dropped in the next. */
  private opening = 0
  private baselineReady = false
  /** Counts submissions. `currentSubmission` is `null` once settled or discarded. */
  private submissions = 0
  private currentSubmission: number | null = null
  /** Counts `onCloseStart` calls (A-16). */
  private confirmation = 0
  /** Counts departures from `idle`. */
  private idleEpoch = 0
  private destroyed = false

  private readonly host: MachineHost
  private readonly notifier: DirtyNotifier
  private readonly inactivity: InactivityTimer

  constructor(host: MachineHost) {
    this.host = host
    this.notifier = new DirtyNotifier(
      () => host.debounceMs(),
      (isDirty) => host.notifyDirty(isDirty),
    )
    this.inactivity = new InactivityTimer(
      () => this.inactivityDuration(),
      () => {
        if (this.current === 'idle' && this.dirty) host.notifyDirtyInactivity()
      },
    )
  }

  get state(): MachineState {
    return this.current
  }

  get isSubmitting(): boolean {
    return this.submitting
  }

  get submitResult(): SubmitResult | null {
    return this.result
  }

  get isDirty(): boolean {
    return this.dirty
  }

  get isOpen(): boolean {
    return this.current === 'idle' || this.current === 'submitting' || this.current === 'confirmingClose'
  }

  /** The consumer set `open` (#1, #11, #13). */
  setOpen(open: boolean): void {
    if (this.destroyed) return
    if (open) {
      if (!this.isOpen) this.enter('opening')
    } else if (this.isOpen) {
      // #11
      this.notifier.cancel()
      this.leaveIdle('closing')
      this.host.beginExit()
      this.host.changed()
    }
  }

  /** #12 */
  exitFinished(): void {
    if (this.destroyed || this.current !== 'closing') return
    this.current = 'closed'
    this.host.changed()
    this.host.closed()
  }

  /** #2. The caller has already cancelled the native submission. */
  submit(submitter: HTMLElement | null = null): void {
    if (this.destroyed || this.current !== 'idle') return
    // Collected before any state change can cause a re-render (A-08).
    let data: unknown
    let collected = true
    try {
      data = this.host.collectData()
    } catch (error) {
      // A throwing value source is treated as a throwing `onSubmit`, which is not called (spec §6).
      console.error(error)
      collected = false
    }
    const id = ++this.submissions
    this.currentSubmission = id
    this.leaveIdle('submitting')
    this.submitting = true
    this.result = null
    this.host.changed()

    if (!collected) {
      this.settle(id, failure)
      return
    }

    let returned: unknown
    try {
      returned = this.host.callSubmit(data, { submitter })
      if (isThenable(returned)) {
        Promise.resolve(returned).then(
          (value) => this.settle(id, () => interpret(value)),
          () => this.settle(id, failure),
        )
        return
      }
    } catch {
      this.settle(id, failure)
      return
    }
    // A non-promise return value settles at once (A-07).
    this.settle(id, () => interpret(returned))
  }

  /** #3–#5. */
  requestClose(reason: RequestReason): void {
    if (this.destroyed || this.current !== 'idle') return
    if (this.host.preventCloseWhenDirty() && this.dirty) return // #3
    if (!this.host.hasCloseStart()) {
      this.host.requestOpenChange(reason) // #4
      return
    }
    // #5
    const id = ++this.confirmation
    this.leaveIdle('confirmingClose')
    this.host.changed()
    let answer: unknown
    try {
      answer = this.host.callCloseStart(reason)
      if (isThenable(answer)) {
        Promise.resolve(answer).then(
          (value) => this.answer(id, reason, value !== false),
          () => this.answer(id, reason, false),
        )
        return
      }
    } catch {
      this.answer(id, reason, false)
      return
    }
    this.answer(id, reason, answer !== false)
  }

  /** #14, for a changed `formKey` or the `restart` action. */
  restart(): void {
    if (this.destroyed || !this.isOpen) return
    this.host.restarting()
    // The pending value is being discarded; the capture then sends `false` if needed.
    this.notifier.cancel()
    this.enter('restart')
  }

  /** An observable value change may have happened. */
  valuesChanged(): void {
    if (this.destroyed || !this.isOpen || !this.baselineReady) return
    this.setDirty(this.host.computeDirty())
    // Every value change counts as activity, also one that leaves `isDirty` as it was.
    if (!this.dirty) this.inactivity.stop()
    else if (this.current === 'idle') this.inactivity.restart()
  }

  /** `dirtyInactivityMs` or `onDirtyInactivity` changed. */
  syncDirtyInactivity(): void {
    if (!isTimerDuration(this.inactivityDuration())) this.inactivity.stop()
  }

  resetDirtyBaseline(): void {
    if (this.destroyed || !this.canReset()) return
    const opening = this.opening
    this.host.afterRender(() => {
      if (this.destroyed || opening !== this.opening || !this.canReset()) return
      this.recapture()
    })
  }

  /** The container unmounted: later settlements and answers are ignored. */
  destroy(): void {
    this.destroyed = true
    this.notifier.cancel()
    this.inactivity.stop()
  }

  /** `undefined` while dirty inactivity is disabled. */
  private inactivityDuration(): number | undefined {
    return this.host.hasDirtyInactivity() ? this.host.dirtyInactivityMs() : undefined
  }

  /** #6, #7 and #10 return to `idle`: the timer starts again if the form is still dirty. */
  private resumeInactivity(): void {
    if (this.dirty) this.inactivity.restart()
  }

  private canReset(): boolean {
    return this.current === 'idle' || this.current === 'confirmingClose'
  }

  /** #1, also performed by #13 and, without opening anything, by #14. */
  private enter(kind: 'opening' | 'restart'): void {
    const opening = ++this.opening
    this.idleEpoch++
    this.current = 'idle'
    this.currentSubmission = null
    this.submitting = false
    this.result = null
    this.baselineReady = false
    this.dirty = false
    this.inactivity.stop()
    // A restart is not an opening: the host keeps the element that opened the container.
    if (kind === 'opening') this.host.opening()
    this.host.changed()
    this.host.afterRender(() => {
      if (this.destroyed || opening !== this.opening || !this.isOpen) return
      this.host.captureBaseline()
      this.baselineReady = true
      this.notifier.recaptured() // the capture on opening is a recapture
    })
  }

  private leaveIdle(to: MachineState): void {
    this.idleEpoch++
    this.inactivity.stop()
    this.current = to
  }

  /** #6, #7 */
  private answer(id: number, reason: RequestReason, allowed: boolean): void {
    if (this.destroyed || this.current !== 'confirmingClose' || id !== this.confirmation) return
    this.current = 'idle'
    this.resumeInactivity()
    this.host.changed()
    if (allowed) this.host.requestOpenChange(reason)
  }

  /** #8–#10 and late or discarded settlements (Submission Tracking). */
  private settle(id: number, outcome: () => SubmitResult): void {
    if (this.destroyed || id !== this.currentSubmission) return
    this.currentSubmission = null
    this.submitting = false
    if (this.current !== 'submitting') {
      this.host.changed() // late settlement
      return
    }
    let result: SubmitResult
    try {
      result = outcome()
    } catch {
      result = failure()
    }
    this.current = 'idle'
    this.result = result
    const closeOnSuccess = this.host.closeOnSuccess()
    const epoch = this.idleEpoch
    if (result.status !== 'success') this.resumeInactivity()
    this.host.changed()
    if (result.status !== 'success') return // #10

    this.host.afterRender(() => {
      if (this.destroyed || this.current !== 'idle' || epoch !== this.idleEpoch) return
      this.recapture()
      if (closeOnSuccess && epoch === this.idleEpoch) this.host.requestOpenChange('success') // #8
    })
  }

  private recapture(): void {
    // Without a new baseline, `isDirty` still describes the old one, so unsaved work stays protected.
    if (!this.host.captureBaseline()) return
    this.baselineReady = true
    const was = this.dirty
    this.dirty = false
    this.inactivity.stop()
    this.notifier.recaptured()
    if (was) this.host.changed()
  }

  private setDirty(isDirty: boolean): void {
    if (isDirty === this.dirty) return
    this.dirty = isDirty
    this.notifier.changed(isDirty)
    this.host.changed()
  }
}
