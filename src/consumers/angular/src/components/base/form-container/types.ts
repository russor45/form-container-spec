/** Types of the specification's §4, §6, §7 and §11. */

export type FcsPosition = 'top' | 'bottom' | 'left' | 'right' | 'center' | 'inline'

export type FooterPlacement = 'insideForm' | 'outsideForm'

export type CloseReason = 'cancel' | 'escape' | 'outside' | 'close-button' | 'success'

/** The reasons a consumer can pass to `requestClose`. */
export type ActionCloseReason = 'cancel' | 'close-button'

export interface ErrorDetails {
  /** Keyed by control name. */
  fields?: Record<string, string>
  /** Messages not tied to a single field. */
  global?: string[]
}

export type SubmitResult =
  | { status: 'success'; data?: any }
  | { status: 'error'; errors: ErrorDetails; retryable?: boolean }
  | { status: 'blocked'; reason: string; allowOverride?: boolean }

export type SubmitData = Record<string, any>

export interface SubmitDetails {
  /** The `submitter` of the `submit` event: `null` for `requestSubmit()` without an argument. */
  submitter: HTMLElement | null
}

export type SubmitHandler = (
  data: SubmitData,
  details: SubmitDetails,
) => void | SubmitResult | Promise<void | SubmitResult>

export type CloseStartHandler = (reason: Exclude<CloseReason, 'success'>) => Promise<boolean> | boolean

export type DirtyInactivityHandler = () => void

/** The payload of `closeRequest`, emitted just before `openChange(false)`. */
export interface CloseRequest {
  reason: CloseReason
}

/** What every slot receives (§11). */
export interface FcsSlotData {
  readonly formId: string
  readonly titleId: string
  readonly isDirty: boolean
  readonly isSubmitting: boolean
  readonly submitResult: SubmitResult | null
  readonly resetDirtyBaseline: () => void
  readonly requestClose: (reason: ActionCloseReason) => void
  readonly retry: () => void
  readonly restart: () => void
}
