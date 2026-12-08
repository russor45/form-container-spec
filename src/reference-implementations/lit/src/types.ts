/** Public types, mirroring spec §4, §6, §7 and §11. */

export type Position = 'top' | 'bottom' | 'left' | 'right' | 'center' | 'inline'

export type CloseReason = 'cancel' | 'escape' | 'outside' | 'close-button' | 'success'

export type RequestReason = Exclude<CloseReason, 'success'>

export type ActionCloseReason = 'cancel' | 'close-button'

export type FooterPlacement = 'insideForm' | 'outsideForm'

export interface ErrorDetails {
  /** Keyed by control name. */
  fields?: Record<string, string>
  /** Messages not tied to a single field. */
  global?: string[]
}

export type SubmitResult =
  | { status: 'success'; data?: unknown }
  /** `retryable` says that submitting again may succeed, so a retry may be offered. */
  | { status: 'error'; errors: ErrorDetails; retryable?: boolean }
  | { status: 'blocked'; reason: string; allowOverride?: boolean }

export type SubmitData = Record<string, any>

/** The second argument of `onSubmit` (spec §6, Submit Details). */
export interface SubmitDetails {
  /** What submitted the form: the submit button, or `null` for `requestSubmit()` without one. */
  submitter: HTMLElement | null
}

export type SubmitHandler = (
  data: SubmitData,
  details: SubmitDetails,
) => void | SubmitResult | Promise<void | SubmitResult>

/**
 * Replaces the built-in comparison of form values (spec §8, Dirty Tracking). Synchronous,
 * deterministic and free of side effects; must not mutate either argument. A throw means "not equal".
 */
export type ValuesEqual = (baseline: SubmitData, current: SubmitData) => boolean

export type OpenChangeHandler = (open: boolean, details?: { reason: CloseReason }) => void

export type CloseStartHandler = (reason: RequestReason) => Promise<boolean> | boolean

/** §7 state. */
export interface ContainerState {
  readonly isDirty: boolean
  readonly isSubmitting: boolean
  readonly submitResult: SubmitResult | null
}

/** §11: passed to every slot render function. */
export interface SlotData extends ContainerState {
  formId: string
  titleId: string
  resetDirtyBaseline(): void
  requestClose(reason: ActionCloseReason): void
  /** Submits again; takes effect only while `idle` after a retryable error (spec §7). */
  retry(): void
  /** Discards the edits and starts over; takes effect only while open (spec §8, #14). */
  restart(): void
  /** Reports a value change made through code (spec §7); takes effect only while open. */
  notifyValueChange(): void
}

/** Returns any Lit renderable. */
export type SlotRenderer = (data: SlotData) => unknown

export interface Slots {
  header?: SlotRenderer
  content?: SlotRenderer
  footer?: SlotRenderer
  notifications?: SlotRenderer
}
