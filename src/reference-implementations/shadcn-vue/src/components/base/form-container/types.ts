import type { HTMLAttributes } from 'vue'

/** Spatial placement of the container (protocol §3). */
export type Position = 'top' | 'bottom' | 'left' | 'right' | 'center' | 'inline'

/** What caused a close request (protocol §4). */
export type CloseReason = 'cancel' | 'escape' | 'outside' | 'close-button' | 'success'

/** The reasons of a close request: every reason except `success`. */
export type CloseRequestReason = Exclude<CloseReason, 'success'>

/** The reasons accepted by the `requestClose` action (protocol §7). */
export type ActionCloseReason = 'cancel' | 'close-button'

export type FooterPlacement = 'insideForm' | 'outsideForm'

export type ContainerState = 'closed' | 'idle' | 'submitting' | 'confirmingClose' | 'closing'

export interface ErrorDetails {
  /** Messages keyed by control name. */
  fields?: Record<string, string>
  /** Messages not tied to a single field. */
  global?: string[]
}

/** The outcome of a submission (protocol §6). */
export type SubmitResult =
  | { status: 'success'; data?: unknown }
  | { status: 'error'; errors: ErrorDetails; retry?: () => void }
  | { status: 'blocked'; reason: string; allowOverride?: boolean }

export type FormValue = FormDataEntryValue | FormDataEntryValue[]

/** Submit data: one key per entry name; an array when a name has two or more entries (protocol §6). */
export type FormValues = Record<string, FormValue>

export type SubmitHandler = (data: FormValues) => void | SubmitResult | Promise<void | SubmitResult>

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

export interface FormContainerProps {
  position: Position
  open: boolean
  onSubmit: SubmitHandler
  /** Asked before a close request is honoured; answer `false` to keep the container open. */
  onCloseStart?: CloseStartHandler
  /** Default header title. Falls back to `labels.title`, then "Form". */
  title?: string
  mobilePosition?: Position
  footerPlacement?: FooterPlacement
  closeOnSuccess?: boolean
  preventCloseWhenDirty?: boolean
  lazy?: boolean
  debounceMs?: number
  /** Optional description rendered in the default header and referenced by the dialog. */
  description?: string
  /** Heading level of the default title. */
  titleLevel?: 1 | 2 | 3 | 4 | 5 | 6
  /** A viewport narrower than this many pixels is mobile. */
  mobileBreakpoint?: number
  /** Whether pointer interaction outside a positioned container requests closure. */
  closeOnInteractOutside?: boolean
  labels?: Partial<FormContainerLabels>
  /** Classes for the container element. */
  class?: HTMLAttributes['class']
  /** Classes for the content region. */
  contentClass?: HTMLAttributes['class']
}

/** Data passed to every slot and available through `useFormContainerContext()` (protocol §11). */
export interface FormContainerSlotProps {
  formId: string
  titleId: string
  descriptionId: string
  isDirty: boolean
  isSubmitting: boolean
  submitResult: SubmitResult | null
  resetDirtyBaseline: () => void
  requestClose: (reason: ActionCloseReason) => void
}
