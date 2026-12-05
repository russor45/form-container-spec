/**
 * The container lifecycle of spec §8 as a framework-free state machine.
 * Transition numbers (#1–#14) refer to the table in §8.
 */
import { devWarn } from './dev.js'
import type {
  ActionCloseReason,
  CloseReason,
  CloseRequestReason,
  ContainerState,
  SubmitData,
  SubmitDetails,
  SubmitResult,
} from './types.js'
import { createDirtyNotifier } from './dirtyNotifier.js'
import { createInactivityTimer, isTimerDuration } from './inactivityTimer.js'

export interface MachineSnapshot {
  state: ContainerState
  isDirty: boolean
  isSubmitting: boolean
  submitResult: SubmitResult | null
  /** Increments on every #1, #13 and #14, so each opening and restart can be told apart. */
  openingId: number
}

/**
 * Why the values are read: to capture the dirty baseline, to compare the current values with it,
 * or to build the submit data (spec §6, §8).
 */
export type ValuesPurpose = 'baseline' | 'current' | 'submit'

/** How the container started over: by opening (#1, #13) or by a restart (#14). */
export type EntryKind = 'opening' | 'restart'

export interface MachineEffects {
  emitOpenChange(reason: CloseReason): void
  emitDirtyChange(isDirty: boolean): void
  emitCloseComplete(): void
  callOnSubmit(data: SubmitData, details: SubmitDetails): unknown
  /** The consumer's `onCloseStart`, if one is provided right now. */
  closeStartHandler(): ((reason: CloseRequestReason) => unknown) | undefined
  /** The consumer's `onDirtyInactivity`, if one is provided right now. */
  dirtyInactivityHandler(): (() => void) | undefined
  /**
   * The current form values, or `null` when there is nothing to read. Opaque to the machine. A read
   * for the baseline or a comparison must not change when the consumer later mutates its values.
   */
  captureValues(purpose: ValuesPurpose): unknown
  /** Whether two reads are equal (spec §8, Dirty Tracking). May throw; a throw means "not equal". */
  compareValues(baseline: unknown, current: unknown): boolean
  /** The submit data for a read made for `submit` (spec §6). */
  toSubmitData(values: unknown): SubmitData
  /** Runs `fn` once pending renders have been applied. */
  afterRender(fn: () => void): void
  /** Runs `fn` once the content of the current opening has rendered. */
  whenContentReady(fn: () => void): void
  /** `kind` is `opening` while the focus move of an opening is still owed. */
  moveFocus(kind: EntryKind): void
  /** #14 is about to apply: the state and the content are still those being discarded. */
  restarting(): void
}

export interface MachineConfig {
  closeOnSuccess(): boolean
  preventCloseWhenDirty(): boolean
  debounceMs(): number
  dirtyInactivityMs(): number | undefined
  genericError(): string
}

export interface FormContainerMachine {
  readonly snapshot: MachineSnapshot
  mount(open: boolean): void
  setOpen(open: boolean): void
  /** #2. Returns whether a submission started. Native submission is cancelled by the caller. */
  submit(submitter?: HTMLElement | null): boolean
  /** A close request from any source. */
  closeRequest(reason: CloseRequestReason): void
  /** The public `requestClose` action. */
  requestClose(reason: ActionCloseReason): void
  resetDirtyBaseline(): void
  /** #14, for a changed `formKey` or the `restart` action. */
  restart(): void
  /** Re-evaluates `isDirty` after an observable value change. */
  updateDirty(): void
  /** The `notifyValueChange` action: a value change made through code (spec §7). */
  notifyValueChange(): void
  /**
   * Reads the values again after a change already reported, for example once the framework has
   * put a rejected edit back. Counts as activity only if they differ.
   */
  recheckDirty(): void
  /** `dirtyInactivityMs` or `onDirtyInactivity` changed. */
  syncDirtyInactivity(): void
  /** #12: the exit transition completed. */
  exitComplete(): void
  unmount(): void
}

function isThenable(value: unknown): value is PromiseLike<unknown> {
  return typeof (value as PromiseLike<unknown> | null | undefined)?.then === 'function'
}

export function createFormContainerMachine(
  effects: MachineEffects,
  config: MachineConfig,
  snapshot: MachineSnapshot = {
    state: 'closed',
    isDirty: false,
    isSubmitting: false,
    submitResult: null,
    openingId: 0,
  },
): FormContainerMachine {
  let baseline: unknown = null
  let submissionCounter = 0
  let currentSubmission: number | null = null
  let confirmToken = 0
  /** The values as last read after a value change. */
  let observed: unknown = null
  /** Increments whenever the container leaves `idle` or starts over. */
  let idleEpoch = 0
  let unmounted = false
  /** An opening has not yet moved focus, so a restart in the meantime still has to. */
  let openingFocusOwed = false

  const notifier = createDirtyNotifier(
    (isDirty) => guard(() => effects.emitDirtyChange(isDirty)),
    () => config.debounceMs(),
  )

  /** `undefined` while dirty inactivity is disabled. */
  const inactivityDuration = (): number | undefined =>
    effects.dirtyInactivityHandler() ? config.dirtyInactivityMs() : undefined

  const inactivity = createInactivityTimer(() => {
    if (snapshot.state !== 'idle' || !snapshot.isDirty) return
    guard(() => effects.dirtyInactivityHandler()?.())
  }, inactivityDuration)

  /** #6, #7 and #10 return to `idle`: the timer starts again if the form is still dirty. */
  function resumeInactivity(): void {
    if (snapshot.isDirty) inactivity.restart()
  }

  /** Consumer code and deferred work must never break a settlement or a timer. */
  function guard(fn: () => void): void {
    try {
      fn()
    } catch (error) {
      console.error(error)
    }
  }

  const isOpenState = (): boolean =>
    snapshot.state === 'idle' || snapshot.state === 'submitting' || snapshot.state === 'confirmingClose'

  function setDirty(isDirty: boolean): void {
    snapshot.isDirty = isDirty
    notifier.update(isDirty)
  }

  /** A throwing comparison counts as "not equal", so that unsaved work stays protected. */
  function compare(a: unknown, b: unknown): boolean {
    try {
      return effects.compareValues(a, b)
    } catch (error) {
      console.error(error)
      return false
    }
  }

  /** `null` when there is nothing to read, or when reading threw, which is reported. */
  function read(purpose: ValuesPurpose): unknown {
    try {
      return effects.captureValues(purpose) ?? null
    } catch (error) {
      console.error(error)
      return null
    }
  }

  function recaptureBaseline(): void {
    const values = read('baseline')
    if (values === null) return
    baseline = values
    snapshot.isDirty = false
    inactivity.stop()
    notifier.recapture()
  }

  /** #1 and #13, also performed by #14. */
  function enterOpening(kind: EntryKind): void {
    if (kind === 'opening') openingFocusOwed = true
    const opening = ++snapshot.openingId
    idleEpoch++
    confirmToken++
    currentSubmission = null
    baseline = null
    inactivity.stop()
    snapshot.isSubmitting = false
    snapshot.isDirty = false
    snapshot.submitResult = null
    snapshot.state = 'idle'

    effects.whenContentReady(() => {
      if (unmounted || snapshot.openingId !== opening || !isOpenState()) return
      recaptureBaseline()
      const owed = openingFocusOwed
      openingFocusOwed = false
      effects.moveFocus(owed ? 'opening' : kind)
    })
  }

  function interpret(outcome: unknown): SubmitResult {
    if (outcome === undefined || outcome === null) return { status: 'success' }

    const result = outcome as Partial<SubmitResult>
    switch (result.status) {
      case 'success':
      case 'blocked':
        return result as SubmitResult
      case 'error':
        return result.errors ? (result as SubmitResult) : { ...result, status: 'error', errors: {} }
      default:
        devWarn('onSubmit returned a value that is not a SubmitResult; it is treated as an error.')
        return failure()
    }
  }

  const failure = (): SubmitResult => ({ status: 'error', errors: { global: [config.genericError()] } })

  /** Submission Tracking: only the current submission's settlement has an effect. */
  function settle(submission: number, result: () => SubmitResult): void {
    if (unmounted || currentSubmission !== submission) return

    guard(() => {
      if (snapshot.state !== 'submitting') {
        // Late settlement.
        snapshot.isSubmitting = false
        return
      }

      const interpreted = result()
      snapshot.isSubmitting = false
      snapshot.submitResult = interpreted
      snapshot.state = 'idle'
      if (interpreted.status !== 'success') {
        resumeInactivity()
        return
      }

      // #8 / #9: capture once the consumer's pending renders are applied.
      const shouldClose = config.closeOnSuccess()
      const epoch = idleEpoch
      effects.afterRender(() => {
        if (unmounted || idleEpoch !== epoch) return
        guard(() => {
          recaptureBaseline()
          if (shouldClose) effects.emitOpenChange('success')
        })
      })
    })
  }

  function evaluateDirty(isRecheck: boolean): void {
    if (unmounted || !isOpenState() || baseline === null) return
    const values = read('current')
    if (values === null) return
    const unchanged = observed !== null && compare(observed, values)
    observed = values
    setDirty(!compare(baseline, values))
    // Every value change counts as activity, also one that leaves `isDirty` as it was.
    if (!snapshot.isDirty) inactivity.stop()
    else if (snapshot.state === 'idle' && !(isRecheck && unchanged)) inactivity.restart()
  }

  function answerClose(token: number, reason: CloseRequestReason, answer: unknown): void {
    const isStale = (): boolean => unmounted || token !== confirmToken || snapshot.state !== 'confirmingClose'
    if (isStale()) return

    guard(() => {
      try {
        if (answer !== false) effects.emitOpenChange(reason)
      } finally {
        if (!isStale()) {
          snapshot.state = 'idle'
          resumeInactivity()
        }
      }
    })
  }

  function closeRequest(reason: CloseRequestReason): void {
    if (unmounted || snapshot.state !== 'idle') return
    if (config.preventCloseWhenDirty() && snapshot.isDirty) return

    const onCloseStart = effects.closeStartHandler()
    if (!onCloseStart) {
      effects.emitOpenChange(reason)
      return
    }

    snapshot.state = 'confirmingClose'
    idleEpoch++
    inactivity.stop()
    const token = ++confirmToken
    let answer: unknown
    try {
      answer = onCloseStart(reason)
    } catch {
      answer = false
    }

    if (isThenable(answer)) {
      Promise.resolve(answer).then(
        (value) => answerClose(token, reason, value),
        () => answerClose(token, reason, false),
      )
    } else {
      answerClose(token, reason, answer)
    }
  }

  return {
    snapshot,

    mount(open) {
      unmounted = false
      if (open) enterOpening('opening')
    },

    setOpen(open) {
      if (unmounted) return
      if (open) {
        if (snapshot.state === 'closed' || snapshot.state === 'closing') enterOpening('opening')
        return
      }
      if (!isOpenState()) return
      // #11
      notifier.cancel()
      inactivity.stop()
      confirmToken++
      idleEpoch++
      snapshot.state = 'closing'
    },

    submit(submitter = null) {
      if (unmounted || snapshot.state !== 'idle') return false

      let data: SubmitData | undefined
      try {
        data = effects.toSubmitData(effects.captureValues('submit'))
      } catch (error) {
        // Spec §6, Custom Form Values: treated as a throwing `onSubmit`, which is not called.
        console.error(error)
      }
      const submission = ++submissionCounter
      currentSubmission = submission
      idleEpoch++
      inactivity.stop()
      snapshot.isSubmitting = true
      snapshot.submitResult = null
      snapshot.state = 'submitting'

      if (data === undefined) {
        settle(submission, failure)
        return true
      }

      let outcome: unknown
      try {
        outcome = effects.callOnSubmit(data, { submitter })
        if (isThenable(outcome)) {
          Promise.resolve(outcome).then(
            (value) => settle(submission, () => interpret(value)),
            () => settle(submission, failure),
          )
          return true
        }
      } catch {
        settle(submission, failure)
        return true
      }
      settle(submission, () => interpret(outcome))
      return true
    },

    closeRequest,

    requestClose(reason) {
      if (reason !== 'cancel' && reason !== 'close-button') {
        devWarn(`requestClose accepts 'cancel' or 'close-button'; received '${String(reason)}'.`)
        return
      }
      closeRequest(reason)
    },

    resetDirtyBaseline() {
      const accepts = (): boolean => snapshot.state === 'idle' || snapshot.state === 'confirmingClose'
      if (unmounted || !accepts()) return

      const opening = snapshot.openingId
      effects.afterRender(() => {
        if (unmounted || snapshot.openingId !== opening || !accepts()) return
        guard(recaptureBaseline)
      })
    },

    restart() {
      if (unmounted || !isOpenState()) return
      effects.restarting()
      // The pending value is being discarded; the capture then sends `false` if needed.
      notifier.cancel()
      enterOpening('restart')
    },

    updateDirty: () => evaluateDirty(false),
    notifyValueChange: () => evaluateDirty(false),
    recheckDirty: () => evaluateDirty(true),

    syncDirtyInactivity() {
      if (!isTimerDuration(inactivityDuration())) inactivity.stop()
    },

    exitComplete() {
      if (unmounted || snapshot.state !== 'closing') return
      // #12
      snapshot.state = 'closed'
      effects.emitCloseComplete()
    },

    unmount() {
      unmounted = true
      notifier.cancel()
      inactivity.stop()
    },
  }
}
