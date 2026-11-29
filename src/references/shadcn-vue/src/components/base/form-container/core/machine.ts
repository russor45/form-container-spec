/**
 * The container lifecycle of protocol §8 as a framework-free state machine.
 * Transition numbers (#1–#13) refer to the table in §8.
 */
import { devWarn } from '../../../../utils/dev.js'
import type {
  ActionCloseReason,
  CloseReason,
  CloseRequestReason,
  ContainerState,
  FormValues,
  SubmitResult,
} from '../types.js'
import { createDirtyNotifier } from './dirtyNotifier.js'
import { toSubmitData, valuesEqual, type FormEntries } from './formValues.js'

export interface MachineSnapshot {
  state: ContainerState
  isDirty: boolean
  isSubmitting: boolean
  submitResult: SubmitResult | null
  /** Increments on every #1 and #13, so each opening can be told apart. */
  openingId: number
}

export interface MachineEffects {
  emitOpenChange(reason: CloseReason): void
  emitDirtyChange(isDirty: boolean): void
  emitCloseComplete(): void
  callOnSubmit(data: FormValues): unknown
  /** The consumer's `onCloseStart`, if one is provided right now. */
  closeStartHandler(): ((reason: CloseRequestReason) => unknown) | undefined
  /** The current form values, or `null` when there is no form to read. */
  captureValues(): FormEntries | null
  /** Runs `fn` once pending renders have been applied. */
  afterRender(fn: () => void): void
  /** Runs `fn` once the content of the current opening has rendered. */
  whenContentReady(fn: () => void): void
  moveFocus(): void
}

export interface MachineConfig {
  closeOnSuccess(): boolean
  preventCloseWhenDirty(): boolean
  debounceMs(): number
  genericError(): string
}

export interface FormContainerMachine {
  readonly snapshot: MachineSnapshot
  mount(open: boolean): void
  setOpen(open: boolean): void
  /** #2. Returns whether a submission started. Native submission is cancelled by the caller. */
  submit(): boolean
  /** A close request from any source. */
  closeRequest(reason: CloseRequestReason): void
  /** The public `requestClose` action. */
  requestClose(reason: ActionCloseReason): void
  resetDirtyBaseline(): void
  /** Re-evaluates `isDirty` after an observable value change. */
  updateDirty(): void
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
  let baseline: FormEntries | null = null
  let submissionCounter = 0
  let currentSubmission: number | null = null
  let confirmToken = 0
  /** Increments whenever the container leaves `idle` or starts over. */
  let idleEpoch = 0
  let unmounted = false

  const notifier = createDirtyNotifier(
    (isDirty) => guard(() => effects.emitDirtyChange(isDirty)),
    () => config.debounceMs(),
  )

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

  function recaptureBaseline(): void {
    const values = effects.captureValues()
    if (values === null) return
    baseline = values
    snapshot.isDirty = false
    notifier.recapture()
  }

  /** #1 and #13. */
  function enterOpening(): void {
    const opening = ++snapshot.openingId
    idleEpoch++
    confirmToken++
    currentSubmission = null
    baseline = null
    snapshot.isSubmitting = false
    snapshot.isDirty = false
    snapshot.submitResult = null
    snapshot.state = 'idle'

    effects.whenContentReady(() => {
      if (unmounted || snapshot.openingId !== opening || !isOpenState()) return
      recaptureBaseline()
      effects.moveFocus()
    })
  }

  function interpret(outcome: unknown): SubmitResult {
    if (outcome === undefined) return { status: 'success' }

    const result = outcome as Partial<SubmitResult> | null
    switch (result?.status) {
      case 'success':
      case 'blocked':
        return result as SubmitResult
      case 'error':
        return result.errors ? (result as SubmitResult) : { ...result, status: 'error', errors: {} }
      default:
        devWarn('onSubmit returned a value that is not a SubmitResult; it is treated as success.')
        return { status: 'success' }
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
      if (interpreted.status !== 'success') return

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

  function answerClose(token: number, reason: CloseRequestReason, answer: unknown): void {
    const isStale = (): boolean => unmounted || token !== confirmToken || snapshot.state !== 'confirmingClose'
    if (isStale()) return

    guard(() => {
      try {
        if (answer !== false) effects.emitOpenChange(reason)
      } finally {
        if (!isStale()) snapshot.state = 'idle'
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
      if (open) enterOpening()
    },

    setOpen(open) {
      if (unmounted) return
      if (open) {
        if (snapshot.state === 'closed' || snapshot.state === 'closing') enterOpening()
        return
      }
      if (!isOpenState()) return
      // #11
      notifier.cancel()
      confirmToken++
      idleEpoch++
      snapshot.state = 'closing'
    },

    submit() {
      if (unmounted || snapshot.state !== 'idle') return false

      const data = toSubmitData(effects.captureValues() ?? [])
      const submission = ++submissionCounter
      currentSubmission = submission
      idleEpoch++
      snapshot.isSubmitting = true
      snapshot.submitResult = null
      snapshot.state = 'submitting'

      let outcome: unknown
      try {
        outcome = effects.callOnSubmit(data)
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

    updateDirty() {
      if (unmounted || !isOpenState() || baseline === null) return
      const values = effects.captureValues()
      if (values !== null) setDirty(!valuesEqual(baseline, values))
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
    },
  }
}
