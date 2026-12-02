import type { HTMLAttributes, ReactNode, Ref } from 'react'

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

/** The second argument of `onSubmit` (spec §6, Submit Details). */
export interface SubmitDetails {
  /** What submitted the form: the submit button, or `null` for `requestSubmit()` without one. */
  submitter: HTMLElement | null
}

export type SubmitHandler = (
  data: FormValues,
  details: SubmitDetails,
) => void | SubmitResult | Promise<void | SubmitResult>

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
}

/** A slot as a render prop (spec Appendix B). Call no hooks directly inside it. */
export type FormContainerSlot = (slot: FormContainerSlotProps) => ReactNode

/**
 * What a `ref` on the container gives (spec §7). Every property reads the current value, and the
 * object stays readable after the container closes or unmounts.
 */
export interface FormContainerHandle {
  readonly isDirty: boolean
  readonly isSubmitting: boolean
  readonly submitResult: SubmitResult | null
  readonly state: ContainerState
  readonly effectivePosition: Position
  readonly formId: string
  readonly titleId: string
  resetDirtyBaseline: () => void
  requestClose: (reason: ActionCloseReason) => void
  retry: () => void
  restart: () => void
}

/** Every other attribute is applied to the container element. */
export interface FormContainerProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'onSubmit' | 'children'> {
  ref?: Ref<FormContainerHandle>
  position: Position
  open: boolean
  /** The container asks to be closed. Only changing `open` closes it. */
  onOpenChange: (open: false, details: { reason: CloseReason }) => void
  onSubmit: SubmitHandler
  /** Asked before a close request is honoured; answer `false` to keep the container open. */
  onCloseStart?: CloseStartHandler
  onDirtyChange?: (isDirty: boolean) => void
  /**
   * Called once the form has stayed dirty, with no value change, for `dirtyInactivityMs`
   * (spec §8, Dirty Inactivity).
   */
  onDirtyInactivity?: () => void
  onCloseComplete?: () => void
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
   * A positive number of milliseconds turns dirty inactivity on, together with
   * `onDirtyInactivity`. Off by default (spec §8, Dirty Inactivity).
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
   * Whether the browser checks constraint attributes before submitting. `false` sets `noValidate`
   * on the form, for consumers that validate in script, such as with a form library (spec §8,
   * Native Submission).
   */
  nativeValidation?: boolean
  labels?: Partial<FormContainerLabels>
  /** Classes for the container element. */
  className?: string
  /** Classes for the content region. */
  contentClassName?: string
  /** The content slot: nodes, or a function of the slot data. */
  children?: ReactNode | FormContainerSlot
  /** Slots. An absent one gets the default; a supplied one that returns nothing renders nothing. */
  header?: FormContainerSlot
  footer?: FormContainerSlot
  notifications?: FormContainerSlot
}
