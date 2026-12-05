import type { HTMLAttributes } from 'vue'

/** Spatial placement of the container (spec §3). */
export type Position = 'top' | 'bottom' | 'left' | 'right' | 'center' | 'inline'

/** What caused a close request (spec §4). */
export type CloseReason = 'cancel' | 'escape' | 'outside' | 'close-button' | 'success'

/** The reasons of a close request: every reason except `success`. */
export type CloseRequestReason = Exclude<CloseReason, 'success'>

/** The reasons accepted by the `requestClose` action (spec §7). */
export type ActionCloseReason = 'cancel' | 'close-button'

export type FooterPlacement = 'insideForm' | 'outsideForm'

export type ContainerState = 'closed' | 'idle' | 'submitting' | 'confirmingClose' | 'closing'

export interface ErrorDetails {
  /** Messages keyed by control name. */
  fields?: Record<string, string>
  /** Messages not tied to a single field. */
  global?: string[]
}

/** The outcome of a submission (spec §6). */
export type SubmitResult =
  | { status: 'success'; data?: unknown }
  /** `retryable` says that submitting again may succeed, so a retry may be offered. */
  | { status: 'error'; errors: ErrorDetails; retryable?: boolean }
  | { status: 'blocked'; reason: string; allowOverride?: boolean }

export type FormValue = FormDataEntryValue | FormDataEntryValue[]

/** Submit data: one key per entry name; an array when a name has two or more entries (spec §6). */
export type FormValues = Record<string, FormValue>

/** Submit data in general: `FormValues`, or whatever `getValues` returns (spec §6). */
export type SubmitData = Record<string, unknown>

/** The second argument of `onSubmit` (spec §6, Submit Details). */
export interface SubmitDetails {
  /** What submitted the form: the submit button, or `null` for `requestSubmit()` without one. */
  submitter: HTMLElement | null
}

export type SubmitHandler<TValues extends SubmitData = FormValues> = (
  data: TValues,
  details: SubmitDetails,
) => void | SubmitResult | Promise<void | SubmitResult>

/**
 * Replaces the built-in comparison of form values (spec §8, Dirty Tracking). Must be synchronous,
 * deterministic and free of side effects, and must not mutate either argument. A throw counts as
 * "not equal".
 */
export type ValuesEqual<TValues extends SubmitData = FormValues> = (baseline: TValues, current: TValues) => boolean

export type CloseStartHandler = (reason: CloseRequestReason) => boolean | Promise<boolean>

/** User-visible text. Blank values fall back to the English defaults. */
export interface FormContainerLabels {
  title: string
  submit: string
  cancel: string
  close: string
  retry: string
  genericError: string
}

export interface FormContainerProps<TValues extends SubmitData = FormValues> {
  position: Position
  open: boolean
  onSubmit: SubmitHandler<TValues>
  /**
   * Where the form values come from when they are not in the form, such as component state or a
   * form library (spec §6, Custom Form Values). Its result is the submit data and what dirty
   * tracking compares. Changes to reactive values are detected; report others with
   * `notifyValueChange()`. Return plain data, cheaply and synchronously.
   */
  getValues?: () => TValues
  /** Replaces the built-in comparison, with or without `getValues` (spec §8, Dirty Tracking). */
  valuesEqual?: ValuesEqual<TValues>
  /** Asked before a close request is honoured; answer `false` to keep the container open. */
  onCloseStart?: CloseStartHandler
  /**
   * Called once the form has stayed dirty, with no value change, for `dirtyInactivityMs`
   * (spec §8, Dirty Inactivity). Listen with `@dirty-inactivity`. A prop rather than an event,
   * so that the container can tell whether anything listens.
   */
  onDirtyInactivity?: () => void
  /** Default header title. Falls back to `labels.title`, then "Form". */
  title?: string
  /**
   * What the form is showing, such as a record id. A change while open restarts the container, so
   * that nothing carries from one record to another (spec §8, #14).
   */
  formKey?: string | number
  mobilePosition?: Position
  footerPlacement?: FooterPlacement
  closeOnSuccess?: boolean
  preventCloseWhenDirty?: boolean
  lazy?: boolean
  debounceMs?: number
  /**
   * A positive number of milliseconds turns dirty inactivity on, together with a
   * `dirtyInactivity` listener. Off by default (spec §8, Dirty Inactivity).
   */
  dirtyInactivityMs?: number
  /** Optional description rendered in the default header and referenced by the dialog. */
  description?: string
  /** Heading level of the default title. */
  titleLevel?: 1 | 2 | 3 | 4 | 5 | 6
  /** A viewport narrower than this many pixels is mobile. */
  mobileBreakpoint?: number
  /** Whether pointer interaction outside a positioned container requests closure. */
  closeOnInteractOutside?: boolean
  /**
   * Whether the browser checks constraint attributes before submitting. `false` sets `novalidate`
   * on the form, for consumers that validate in script, such as with a form library (spec §8,
   * Native Submission).
   */
  nativeValidation?: boolean
  labels?: Partial<FormContainerLabels>
  /** Classes for the container element. */
  class?: HTMLAttributes['class']
  /** Classes for the content region. */
  contentClass?: HTMLAttributes['class']
}

/** What a template ref to `FormContainer` exposes (spec §7). */
export interface FormContainerExposed {
  readonly isDirty: boolean
  readonly isSubmitting: boolean
  readonly submitResult: SubmitResult | null
  readonly state: ContainerState
  readonly effectivePosition: Position
  readonly formId: string
  readonly titleId: string
  resetDirtyBaseline(): void
  requestClose(reason: ActionCloseReason): void
  retry(): void
  restart(): void
  notifyValueChange(): void
}

/** Data passed to every slot and available through `useFormContainerContext()` (spec §11). */
export interface FormContainerSlotProps {
  formId: string
  titleId: string
  descriptionId: string
  isDirty: boolean
  isSubmitting: boolean
  submitResult: SubmitResult | null
  resetDirtyBaseline: () => void
  requestClose: (reason: ActionCloseReason) => void
  /** Submits again; takes effect only while `idle` after a retryable error (spec §7). */
  retry: () => void
  /** Discards the edits and starts over; takes effect only while open (spec §8, #14). */
  restart: () => void
  /** Reports a value change made through code; takes effect only while open (spec §7). */
  notifyValueChange: () => void
}
