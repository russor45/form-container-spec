/**
 * The contract between the suite and an implementation. Specification types mirror
 * spec/specification.md §4, §6, §7 and §11.
 */
import type { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { NodeSpec } from './nodes.js'

// ── Specification types ─────────────────────────────────────────────────────

export type Position = 'top' | 'bottom' | 'left' | 'right' | 'center' | 'inline'
export type CloseReason = 'cancel' | 'escape' | 'outside' | 'close-button' | 'success'
export type ActionCloseReason = 'cancel' | 'close-button'
export type RegionName = 'header' | 'content' | 'notifications' | 'footer'

export interface ErrorDetails {
  fields?: Record<string, string>
  global?: string[]
}

export type SubmitResult =
  | { status: 'success'; data?: unknown }
  | { status: 'error'; errors: ErrorDetails; retryable?: boolean }
  | { status: 'blocked'; reason: string; allowOverride?: boolean }

export type SubmitData = Record<string, unknown>
export interface SubmitDetails {
  submitter: HTMLElement | null
}
export type SubmitHandler = (
  data: SubmitData,
  details: SubmitDetails,
) => void | SubmitResult | Promise<void | SubmitResult>
export type CloseStartHandler = (reason: Exclude<CloseReason, 'success'>) => Promise<boolean> | boolean

/** Spec §4, exactly. */
export interface SpecProps {
  position: Position
  open: boolean
  onOpenChange: (open: boolean, details?: { reason: CloseReason }) => void
  onSubmit: SubmitHandler
  title?: string
  mobilePosition?: Position
  footerPlacement?: 'insideForm' | 'outsideForm'
  closeOnSuccess?: boolean
  preventCloseWhenDirty?: boolean
  onDirtyChange?: (isDirty: boolean) => void
  onCloseStart?: CloseStartHandler
  onCloseComplete?: () => void
  lazy?: boolean
  debounceMs?: number
  dirtyInactivityMs?: number
  onDirtyInactivity?: () => void
  formKey?: string | number
  /** §6, Custom Form Values (optional feature). */
  getValues?: () => Record<string, unknown>
  /** §8, Dirty Tracking (optional feature). */
  valuesEqual?: (baseline: Record<string, unknown>, current: Record<string, unknown>) => boolean
}

export interface SlotData {
  formId?: string
  titleId?: string
  isDirty: boolean
  isSubmitting: boolean
  submitResult: SubmitResult | null
  resetDirtyBaseline(): void
  requestClose(reason: ActionCloseReason): void
  retry(): void
  restart(): void
  /** Present when the implementation supports custom form values (§6). */
  notifyValueChange?(): void
}

export type SlotRenderer = (data: SlotData) => NodeSpec | NodeSpec[]

export interface Slots {
  content: SlotRenderer
  header?: SlotRenderer
  footer?: SlotRenderer
  notifications?: SlotRenderer
}

export type SlotName = keyof Slots

// ── Adapter ────────────────────────────────────────────────────────────

export interface MountOptions {
  host: HTMLElement
  props: SpecProps
  slots: Slots
}

export interface Mounted {
  /**
   * Changes props the way a consumer's re-render would, re-running the slot renderers.
   * The change is made synchronously; the promise resolves after the framework flushes.
   */
  update(props: Partial<SpecProps>): Promise<void>
  /** §7, consumer side. */
  state(): { isDirty: boolean; isSubmitting: boolean; submitResult: SubmitResult | null }
  /** §7, Actions, consumer side. */
  actions: {
    resetDirtyBaseline(): void
    requestClose(reason: ActionCloseReason): void
    retry(): void
    restart(): void
    /** Present when the implementation supports custom form values (§6). */
    notifyValueChange?(): void
  }
  /** Resolves once pending renders are applied, for example Vue's `nextTick`. */
  flush(): Promise<void>
  unmount(): Promise<void>
}

export interface Capabilities {
  /** Accessible names of the default footer buttons, used to locate them. */
  defaultLabels: { submit: string; cancel: string }
  renderingMode(position: 'left' | 'right' | 'top' | 'bottom'): 'overlay' | 'non-blocking'
  /** §8, Control Model: whether outside interaction issues a close request. */
  outsideInteractionCloses: boolean
  /** Default 768. */
  mobileBreakpoint?: number
  /** Accessible name of the retry control, only if the implementation presents one. */
  retryLabel?: string
  locateRegion?(container: Element, name: RegionName): Element | null
  /** Whether the implementation supports custom form values (§6, MAY). Default false. */
  customFormValues?: boolean
}

export interface Adapter {
  name: string
  capabilities: Capabilities
  mount(options: MountOptions): Promise<Mounted> | Mounted
}

// ── Injected tooling ───────────────────────────────────────────────────

/** The test runner, passed in so that only one copy of Vitest is ever loaded. */
export interface Runner {
  describe: typeof describe
  it: typeof it
  expect: typeof expect
  beforeEach: typeof beforeEach
  afterEach: typeof afterEach
  vi: typeof vi
}

/** The parts of `vitest/browser` the suite uses. */
export interface Browser {
  page: {
    viewport(width: number, height: number): Promise<void>
    getByRole(role: any, options?: any): { elements(): Element[] }
  }
  userEvent: {
    click(element: Element, options?: any): Promise<void>
    keyboard(text: string): Promise<unknown>
    tab(options?: { shift?: boolean }): Promise<void>
    upload(element: Element, files: File | File[]): Promise<void>
    fill(element: Element, text: string): Promise<void>
  }
}

export type Level = 'MUST' | 'SHOULD'
