/**
 * `<fcs-form-container>`: the DOM side of the specification. The lifecycle lives in `machine.ts`;
 * this element renders it, supplies it with form values, and handles focus, dialogs and slots.
 * See DESIGN.md.
 */
import { html, LitElement, nothing, render, type PropertyValues, type TemplateResult } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { EditLock } from './edit-lock.js'
import { activeElement, contains, initialFocusTarget, tabbables } from './focus.js'
import {
  cloneValues,
  sameValues,
  snapshot,
  snapshotToData,
  structuredEqual,
  toSubmitData,
  type Snapshot,
} from './form-data.js'
import { ContainerMachine, type MachineHost } from './machine.js'
import { defaultNotifications } from './messages.js'
import { DEFAULT_MOBILE_BREAKPOINT, isPosition, resolvePosition } from './position.js'
import { adoptStyles } from './styles.js'
import type {
  ActionCloseReason,
  CloseReason,
  CloseStartHandler,
  FooterPlacement,
  OpenChangeHandler,
  Position,
  RequestReason,
  SlotData,
  SlotRenderer,
  Slots,
  SubmitData,
  SubmitHandler,
  SubmitResult,
  ValuesEqual,
} from './types.js'

const DEFAULT_TITLE = 'Form'
const DEFAULT_SUBMIT_LABEL = 'Save'
const DEFAULT_CANCEL_LABEL = 'Cancel'
const DEFAULT_DEBOUNCE_MS = 300

let instances = 0
/** Open modal containers, topmost last. */
const modalStack: FcsFormContainer[] = []

const text = (value: string | null | undefined, fallback: string) => value?.trim() || fallback

/** Reports an error from consumer code without letting it interrupt the container. */
function guarded(call: () => void): void {
  try {
    call()
  } catch (error) {
    reportError(error)
  }
}

export class FcsFormContainer extends LitElement {
  static override properties = {
    position: { type: String },
    open: { type: Boolean },
    formTitle: { type: String, attribute: 'form-title' },
    formKey: {
      type: String,
      attribute: 'form-key',
      hasChanged: (value: unknown, previous: unknown) => !Object.is(value, previous),
    },
    mobilePosition: { type: String, attribute: 'mobile-position' },
    footerPlacement: { type: String, attribute: 'footer-placement' },
    closeOnSuccess: {
      attribute: 'close-on-success',
      converter: { fromAttribute: (value: string | null) => value !== 'false' },
    },
    nativeValidation: {
      attribute: 'native-validation',
      converter: { fromAttribute: (value: string | null) => value !== 'false' },
    },
    preventCloseWhenDirty: { type: Boolean, attribute: 'prevent-close-when-dirty' },
    lazy: { type: Boolean },
    debounceMs: { type: Number, attribute: 'debounce-ms' },
    dirtyInactivityMs: { type: Number, attribute: 'dirty-inactivity-ms' },
    mobileBreakpoint: { type: Number, attribute: 'mobile-breakpoint' },
    headingLevel: { type: Number, attribute: 'heading-level' },
    submitLabel: { type: String, attribute: 'submit-label' },
    cancelLabel: { type: String, attribute: 'cancel-label' },
    slots: { attribute: false },
    onOpenChange: { attribute: false },
    onSubmit: { attribute: false },
    onDirtyChange: { attribute: false },
    onDirtyInactivity: { attribute: false },
    onCloseStart: { attribute: false },
    onCloseComplete: { attribute: false },
    getValues: { attribute: false },
    valuesEqual: { attribute: false },
  }

  declare formTitle?: string
  /** What the form is showing. A change while open restarts the container (spec §8, #14). */
  declare formKey?: string | number
  declare footerPlacement?: FooterPlacement
  declare closeOnSuccess?: boolean
  /**
   * Whether the browser checks constraint attributes before submitting. `false` (or
   * `native-validation="false"`) sets `novalidate` on the form, for consumers that validate in
   * script (spec §8, Native Submission). Defaults to `true`.
   */
  declare nativeValidation?: boolean
  declare preventCloseWhenDirty?: boolean
  declare lazy?: boolean
  declare debounceMs?: number
  /**
   * A positive number of milliseconds turns dirty inactivity on, together with
   * `onDirtyInactivity`. Off by default (spec §8, Dirty Inactivity).
   */
  declare dirtyInactivityMs?: number
  declare mobileBreakpoint?: number
  declare headingLevel?: number
  declare submitLabel?: string
  declare cancelLabel?: string
  declare slots?: Slots
  declare onOpenChange?: OpenChangeHandler
  declare onSubmit?: SubmitHandler
  declare onDirtyChange?: (isDirty: boolean) => void
  /** Called once the form has stayed dirty, with no value change, for `dirtyInactivityMs`. */
  declare onDirtyInactivity?: () => void
  declare onCloseStart?: CloseStartHandler
  declare onCloseComplete?: () => void
  /**
   * Where the form values come from when they are not in the form, such as script state
   * (spec §6, Custom Form Values). Its result is the submit data and what dirty tracking compares.
   * Report each change with `notifyValueChange()`, or with an `input` event inside the form.
   */
  declare getValues?: () => SubmitData
  /** Replaces the built-in comparison, with or without `getValues` (spec §8, Dirty Tracking). */
  declare valuesEqual?: ValuesEqual

  readonly formId: string
  readonly titleId: string

  #open = false
  #position: Position | undefined
  #lastValidPosition: Position | undefined
  #mobilePosition: Position | undefined
  #warnedMixed = false

  #machine = this.#createMachine()
  #mounted = false
  /** A snapshot of the form, or a copy of what `getValues` returned. */
  #baseline: unknown = new Map()
  /** The `getValues` in effect at the last baseline capture, or `null` for the form (spec §6). */
  #source: (() => SubmitData) | null = null
  #announced: [boolean, boolean, SubmitResult | null] = [false, false, null]

  /** Holds the header and form. Moved, never re-created, when the container element changes. */
  readonly #surface = document.createElement('div')
  /** Slot content is keyed by this, so that a later opening starts with new controls (A-10). */
  #contentEpoch = 0
  #hasOpened = false

  /** Post-render work that `updateComplete` waits for. */
  readonly #pending = new Set<Promise<void>>()
  #focusRequested = false
  /** True from #11 until the exit completes or the container reopens. */
  #exiting = false
  /** Identifies the current exit, so that an aborted one cannot complete. */
  #exitToken = 0
  #runningExit = -1
  #opener: HTMLElement | null = null
  readonly #lock = new EditLock()
  /** The element focused when the current submission started. */
  #submitFocus: HTMLElement | null = null
  /** An opening since the last update takes in a `formKey` that changed with it. */
  #openedThisUpdate = false
  /** Where focus was when a restart began, until focus has been dealt with. */
  #restartFocus: {
    element: Element | null
    inside: boolean
    /** The container held focus because the content was locked. */
    parked: boolean
  } | null = null
  /** The submitter of the latest submission, for `retry`. */
  #lastSubmitter: HTMLElement | null = null
  /** Focus to put back after the container element changed. */
  #keepFocus: HTMLElement | null = null
  /** The container itself had focus when its kind changed, as while submitting. */
  #keepContainerFocus = false
  #renderedInline: boolean | undefined
  #pressedOutside = false

  #listenRoot: Node | undefined
  #media: MediaQueryList | undefined
  #resizeObserver: ResizeObserver | undefined
  #mutationObserver: MutationObserver | undefined

  constructor() {
    super()
    const id = `fcs-${++instances}-${Math.random().toString(36).slice(2, 8)}`
    this.formId = `${id}-form`
    this.titleId = `${id}-title`
    this.#surface.setAttribute('data-fcs-surface', '')
  }

  protected override createRenderRoot(): HTMLElement {
    return this
  }

  // ── Inputs with behaviour ────────────────────────────────────────────

  get open(): boolean {
    return this.#open
  }

  /** Drives the state machine synchronously once mounted (A-13). */
  set open(value: boolean) {
    this.#open = Boolean(value)
    if (this.#mounted) this.#machine.setOpen(this.#open)
  }

  get position(): Position | undefined {
    return this.#position
  }

  set position(value: Position | undefined) {
    this.#position = value
    if (isPosition(value)) this.#lastValidPosition = value
    else if (value != null) console.warn(`fcs-form-container: ignoring invalid position "${String(value)}".`)
  }

  get mobilePosition(): Position | undefined {
    return this.#mobilePosition
  }

  set mobilePosition(value: Position | undefined) {
    this.#mobilePosition = value
    this.#warnedMixed = false
    if (value != null && !isPosition(value)) {
      console.warn(`fcs-form-container: ignoring invalid mobilePosition "${String(value)}".`)
    }
  }

  get effectivePosition(): Position {
    const desktop = this.#lastValidPosition ?? 'center'
    const mobile = isPosition(this.#mobilePosition) ? this.#mobilePosition : undefined
    const { position, mixed } = resolvePosition(desktop, mobile, !window.matchMedia(this.#query()).matches)
    if (mixed && !this.#warnedMixed) {
      this.#warnedMixed = true
      console.warn(
        `fcs-form-container: position "${desktop}" and mobilePosition "${mobile}" mix inline and ` +
          'positioned values; using the default mobile mapping.',
      )
    }
    return position
  }

  // ── §7 state and actions ─────────────────────────────────────────────

  get isDirty(): boolean {
    return this.#machine.isDirty
  }

  get isSubmitting(): boolean {
    return this.#machine.isSubmitting
  }

  get submitResult(): SubmitResult | null {
    return this.#machine.submitResult
  }

  resetDirtyBaseline(): void {
    this.#machine.resetDirtyBaseline()
  }

  requestClose(reason: ActionCloseReason): void {
    this.#machine.requestClose(reason)
  }

  /** Submits the form again, after a retryable error (spec §7). */
  retry(): void {
    const form = this.#form
    const result = this.submitResult
    if (this.#machine.state !== 'idle' || result?.status !== 'error' || result.retryable !== true || !form) return
    // A retry control among the messages goes away with the result, so focus leaves it first.
    if (this.#region('notifications')?.contains(activeElement())) {
      this.querySelector<HTMLElement>(':scope > [data-fcs-container]')?.focus()
    }
    const submitter = this.#lastSubmitter as HTMLButtonElement | null
    if (submitter?.isConnected && submitter.form === form) {
      try {
        form.requestSubmit(submitter)
        return
      } catch {
        // No longer a submit button.
      }
    }
    form.requestSubmit()
  }

  /** Discards the edits and starts over, while open (spec §8, #14). */
  restart(): void {
    this.#machine.restart()
  }

  /** Reports a value change made through code; takes effect only while open (spec §7). */
  notifyValueChange(): void {
    this.#machine.valuesChanged()
  }

  // ── Value source (spec §6, Custom Form Values) ─────────────────────────

  /** The current values: a form snapshot, or a copy of `getValues()`. `null` without a form. */
  #readValues(source = this.#source): unknown {
    if (source) return cloneValues(source())
    return this.#form ? snapshot(new FormData(this.#form)) : null
  }

  #compareValues(baseline: unknown, current: unknown): boolean {
    const custom = this.valuesEqual
    try {
      if (this.#source) {
        return custom
          ? custom(baseline as SubmitData, current as SubmitData)
          : structuredEqual(baseline, current)
      }
      const [a, b] = [baseline as Snapshot, current as Snapshot]
      return custom ? custom(snapshotToData(a), snapshotToData(b)) : sameValues(a, b)
    } catch (error) {
      // Unsaved work stays protected (spec §8).
      console.error(error)
      return false
    }
  }

  /** `false` when reading threw: the baseline and its source are unchanged (spec §6). */
  #captureBaseline(): boolean {
    const source = typeof this.getValues === 'function' ? this.getValues : null
    try {
      const values = this.#readValues(source)
      this.#source = source
      if (values !== null) this.#baseline = values
      return true
    } catch (error) {
      console.error(error)
      return false
    }
  }

  #computeDirty(): boolean {
    let current: unknown
    try {
      current = this.#readValues()
    } catch (error) {
      // `isDirty` is unchanged (spec §6).
      console.error(error)
      return this.isDirty
    }
    return current !== null && !this.#compareValues(this.#baseline, current)
  }

  #collectData(): SubmitData {
    // The value as returned (spec §6); a throw is handled by the machine.
    if (this.#source) return this.#source()
    return toSubmitData(new FormData(this.#form!))
  }

  // ── Mounting ─────────────────────────────────────────────────────────

  override connectedCallback(): void {
    super.connectedCallback()
    adoptStyles(this.getRootNode())
    this.#listen()
    if (!this.#mounted) {
      this.#mounted = true
      this.#machine.setOpen(this.#open)
    }
    this.requestUpdate()
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback()
    // A move disconnects and reconnects in the same task; only a real removal unmounts (A-25).
    queueMicrotask(() => {
      if (!this.isConnected) this.#unmount()
    })
  }

  #unmount(): void {
    if (!this.#mounted) return
    this.#mounted = false
    const wasModal = modalStack.includes(this)
    this.#leaveModalStack()
    this.#machine.destroy()
    this.#machine = this.#createMachine()
    this.#announced = [false, false, null]
    this.#exitToken++
    this.#exiting = false
    this.#focusRequested = false
    this.#openedThisUpdate = false
    this.#restartFocus = null
    this.#submitFocus = null
    this.#lock.release()
    this.#unlisten()
    if (wasModal) this.#returnFocus()
  }

  #listen(): void {
    const root = this.getRootNode()
    this.#unlisten()
    this.#listenRoot = root
    // Both phases: capture is immune to `stopPropagation`, bubble sees values that handlers changed.
    for (const capture of [true, false]) {
      root.addEventListener('input', this.#onValueEvent, capture)
      root.addEventListener('change', this.#onValueEvent, capture)
    }
    root.addEventListener('reset', this.#onReset, true)
    this.ownerDocument.addEventListener('keydown', this.#onDocumentKeydown)
    this.#watchViewport()
    this.#resizeObserver = new ResizeObserver(() => this.#markScrollRegions())
    this.#mutationObserver = new MutationObserver(() => this.#markScrollRegions())
    this.#mutationObserver.observe(this.#surface, { childList: true, subtree: true, characterData: true })
  }

  #unlisten(): void {
    const root = this.#listenRoot
    if (!root) return
    for (const capture of [true, false]) {
      root.removeEventListener('input', this.#onValueEvent, capture)
      root.removeEventListener('change', this.#onValueEvent, capture)
    }
    root.removeEventListener('reset', this.#onReset, true)
    this.ownerDocument.removeEventListener('keydown', this.#onDocumentKeydown)
    this.#media?.removeEventListener('change', this.#onViewportChange)
    this.#media = undefined
    this.#resizeObserver?.disconnect()
    this.#mutationObserver?.disconnect()
    this.#listenRoot = undefined
  }

  #query(): string {
    return `(min-width: ${this.mobileBreakpoint ?? DEFAULT_MOBILE_BREAKPOINT}px)`
  }

  #watchViewport(): void {
    const query = this.#query()
    if (this.#media?.media === window.matchMedia(query).media) return
    this.#media?.removeEventListener('change', this.#onViewportChange)
    this.#media = window.matchMedia(query)
    this.#media.addEventListener('change', this.#onViewportChange)
  }

  readonly #onViewportChange = () => this.requestUpdate()

  // ── The state machine's host ─────────────────────────────────────────

  #createMachine(): ContainerMachine {
    const host: MachineHost = {
      preventCloseWhenDirty: () => this.preventCloseWhenDirty ?? false,
      closeOnSuccess: () => this.closeOnSuccess ?? true,
      debounceMs: () => {
        const value = this.debounceMs
        return typeof value === 'number' && value >= 0 ? value : DEFAULT_DEBOUNCE_MS
      },
      hasCloseStart: () => typeof this.onCloseStart === 'function',
      dirtyInactivityMs: () => this.dirtyInactivityMs,
      hasDirtyInactivity: () => typeof this.onDirtyInactivity === 'function',
      notifyDirtyInactivity: () => guarded(() => this.onDirtyInactivity?.()),
      callCloseStart: (reason) => {
        const handler = this.onCloseStart!
        return handler(reason)
      },
      collectData: () => this.#collectData(),
      callSubmit: (data, details) => {
        const handler = this.onSubmit
        if (!handler) throw new Error('fcs-form-container: onSubmit is not set.')
        return handler(data as Record<string, unknown>, details)
      },
      requestOpenChange: (reason) => this.#emitOpenChange(reason),
      notifyDirty: (isDirty) => {
        guarded(() => this.onDirtyChange?.(isDirty))
        this.#emit('fcs-dirty-change', { isDirty })
      },
      captureBaseline: () => this.#captureBaseline(),
      computeDirty: () => this.#computeDirty(),
      afterRender: (task) => this.#afterRender(task),
      opening: () => this.#opening(),
      restarting: () => this.#restarting(),
      beginExit: () => {
        this.#exitToken++
        this.#exiting = true
        this.#focusRequested = false
        this.requestUpdate()
      },
      closed: () => this.#closed(),
      changed: () => this.#changed(),
    }
    return new ContainerMachine(host)
  }

  #emit(name: string, detail?: unknown): void {
    this.dispatchEvent(new CustomEvent(name, { detail }))
  }

  #emitOpenChange(reason: CloseReason): void {
    guarded(() => this.onOpenChange?.(false, { reason }))
    this.#emit('fcs-open-change', { open: false, reason })
  }

  #changed(): void {
    this.requestUpdate()
    const next: [boolean, boolean, SubmitResult | null] = [this.isDirty, this.isSubmitting, this.submitResult]
    if (next.every((value, index) => value === this.#announced[index])) return
    this.#announced = next
    this.#emit('fcs-state-change')
  }

  #opening(): void {
    // A reopening during the exit keeps the original opener (A-24).
    if (!this.#exiting) {
      const active = activeElement()
      this.#opener = active && !contains(this, active) ? active : null
    }
    this.#exitToken++
    this.#exiting = false
    if (this.#hasOpened) this.#contentEpoch++
    this.#hasOpened = true
    this.#focusRequested = true
    this.#openedThisUpdate = true
    this.#restartFocus = null
    this.#submitFocus = null
    this.requestUpdate()
  }

  /** #14 */
  #restarting(): void {
    // An earlier restart that has not dealt with focus yet knows where it really was.
    if (!this.#restartFocus) {
      const element = activeElement()
      const container = this.querySelector(':scope > [data-fcs-container]')
      this.#restartFocus = {
        element,
        inside: !!element && contains(this, element),
        parked: element === container && this.#machine.state === 'submitting',
      }
    }
    this.#contentEpoch++
    this.#submitFocus = null
    this.#lock.release()
    this.requestUpdate()
  }

  /** #12 */
  #closed(): void {
    this.#exiting = false
    this.#leaveModalStack()
    this.#dialog?.close()
    this.#returnFocus()
    this.requestUpdate()
    guarded(() => this.onCloseComplete?.())
    this.#emit('fcs-close-complete')
  }

  #returnFocus(): void {
    const opener = this.#opener
    const active = activeElement()
    // Not if the consumer has meanwhile put focus somewhere else.
    if (opener?.isConnected && (!active || contains(this, active))) opener.focus()
  }

  #afterRender(task: () => void): void {
    const run = (async () => {
      await null
      await super.getUpdateComplete()
      await this.#contentRendered()
      task()
    })().catch(reportError)
    this.#pending.add(run)
    void run.finally(() => this.#pending.delete(run))
  }

  /** Custom elements in the content may render later than the container (A-09). */
  async #contentRendered(): Promise<void> {
    const updates: unknown[] = []
    for (const element of this.querySelectorAll('*')) {
      if (element.localName.includes('-')) updates.push((element as { updateComplete?: unknown }).updateComplete)
    }
    // A content element that fails to render must not stop the capture.
    await Promise.allSettled(updates)
  }

  protected override async getUpdateComplete(): Promise<boolean> {
    let result = await super.getUpdateComplete()
    while (this.#pending.size) {
      await Promise.all(this.#pending)
      result = await super.getUpdateComplete()
    }
    return result
  }

  // ── Rendering ────────────────────────────────────────────────────────

  get #form(): HTMLFormElement | null {
    return this.#surface.querySelector(':scope > form')
  }

  get #dialog(): HTMLDialogElement | null {
    return this.querySelector(':scope > dialog[data-fcs-container]')
  }

  #region(name: string): HTMLElement | null {
    return this.#surface.querySelector(
      `:scope > [data-fcs-region="${name}"], :scope > form > [data-fcs-region="${name}"]`,
    )
  }

  protected override willUpdate(changed: PropertyValues): void {
    // Here rather than in a setter, so that `open` and `formKey` set together are one opening.
    if (changed.has('formKey') && !this.#openedThisUpdate) this.#machine.restart()
    const inline = this.effectivePosition === 'inline'
    if (this.#renderedInline !== undefined && this.#renderedInline !== inline) {
      const active = activeElement()
      this.#keepFocus = active && contains(this.#surface, active) ? active : null
      this.#keepContainerFocus = !!active && active === this.querySelector(':scope > [data-fcs-container]')
      if (inline) this.#leaveModalStack()
    }
    this.#renderedInline = inline
  }

  protected override update(changed: PropertyValues): void {
    super.update(changed)
    render(this.#surfaceTemplate(), this.#surface, { host: this })
  }

  protected override render(): TemplateResult {
    const position = this.effectivePosition
    const state = this.#machine.state
    const dataState = state === 'closing' || state === 'closed' ? state : 'open'
    if (position === 'inline') {
      return html`<div
        data-fcs-container
        data-position="inline"
        data-state=${dataState}
        ?hidden=${!this.#machine.isOpen}
        tabindex="-1"
      >
        ${this.#surface}
      </div>`
    }
    return html`<dialog
      data-fcs-container
      data-position=${position}
      data-state=${dataState}
      aria-labelledby=${this.titleId}
      closedby="none"
      @cancel=${this.#onCancel}
      @close=${this.#onClose}
      @keydown=${this.#onDialogKeydown}
      @pointerdown=${this.#onPointerdown}
      @click=${this.#onClick}
    >
      ${this.#surface}
    </dialog>`
  }

  #slotData(): SlotData {
    return {
      formId: this.formId,
      titleId: this.titleId,
      isDirty: this.isDirty,
      isSubmitting: this.isSubmitting,
      submitResult: this.submitResult,
      resetDirtyBaseline: () => this.resetDirtyBaseline(),
      requestClose: (reason) => this.requestClose(reason),
      retry: () => this.retry(),
      restart: () => this.restart(),
      notifyValueChange: () => this.notifyValueChange(),
    }
  }

  #surfaceTemplate(): TemplateResult {
    const slots = this.slots ?? {}
    const inline = this.effectivePosition === 'inline'
    const outside = this.footerPlacement === 'outsideForm'
    // With `lazy`, no consumer slot runs before the first opening (A-39).
    const load = !this.lazy || this.#hasOpened
    const slot = (renderer: SlotRenderer) =>
      load ? keyed(this.#contentEpoch, renderer(this.#slotData())) : nothing

    const footer = html`<div data-fcs-region="footer">
      ${slots.footer ? slot(slots.footer) : this.#defaultFooter()}
    </div>`

    return html`<div data-fcs-region="header">
        ${slots.header ? slot(slots.header) : this.#defaultHeading()}
      </div>
      <form
        id=${this.formId}
        aria-labelledby=${inline ? this.titleId : nothing}
        ?novalidate=${this.nativeValidation === false}
        @submit=${this.#onSubmitEvent}
      >
        <div data-fcs-region="content">${slots.content ? slot(slots.content) : nothing}</div>
        <div data-fcs-region="notifications" role="status">
          ${slots.notifications
            ? slot(slots.notifications)
            : defaultNotifications(this.submitResult, this.#form, () => this.retry())}
        </div>
        ${outside ? nothing : footer}
      </form>
      ${outside ? footer : nothing}`
  }

  #defaultHeading(): TemplateResult {
    const title = text(this.formTitle, DEFAULT_TITLE)
    const id = this.titleId
    switch (this.headingLevel) {
      case 1:
        return html`<h1 id=${id}>${title}</h1>`
      case 3:
        return html`<h3 id=${id}>${title}</h3>`
      case 4:
        return html`<h4 id=${id}>${title}</h4>`
      case 5:
        return html`<h5 id=${id}>${title}</h5>`
      case 6:
        return html`<h6 id=${id}>${title}</h6>`
      default:
        return html`<h2 id=${id}>${title}</h2>`
    }
  }

  #defaultFooter(): TemplateResult {
    return html`<div data-fcs-default-footer>
      <button type="button" @click=${() => this.requestClose('cancel')}>
        ${text(this.cancelLabel, DEFAULT_CANCEL_LABEL)}
      </button>
      <button type="submit" form=${this.formId}>${text(this.submitLabel, DEFAULT_SUBMIT_LABEL)}</button>
    </div>`
  }

  // ── After rendering ──────────────────────────────────────────────────

  protected override updated(changed: PropertyValues): void {
    // Disabling dirty inactivity stops a running timer (spec §8, Dirty Inactivity).
    if (changed.has('dirtyInactivityMs') || changed.has('onDirtyInactivity')) {
      this.#machine.syncDirtyInactivity()
    }
    this.#openedThisUpdate = false
    if (!this.isConnected) return
    this.#watchViewport()
    this.#syncDialog()
    this.#restoreKeptFocus()
    this.#syncLock()
    this.#watchRegions()
    if (this.#focusRequested && this.#machine.isOpen) {
      this.#focusRequested = false
      this.#afterRender(() => this.#moveInitialFocus())
    }
    const restarted = this.#restartFocus
    if (restarted && this.#machine.isOpen) {
      this.#restartFocus = null
      this.#afterRender(() => this.#moveRestartFocus(restarted))
    }
    if (this.#exiting && this.#runningExit !== this.#exitToken) this.#runExit()
  }

  #syncDialog(): void {
    const dialog = this.#dialog
    if (!dialog) return
    if (this.#machine.isOpen) {
      if (dialog.open && dialog.matches(':modal')) return
      const active = activeElement()
      if (active && contains(this.#surface, active)) this.#keepFocus ??= active
      if (dialog.open) dialog.close() // open but no longer modal, for example after a move
      dialog.showModal()
      this.#leaveModalStack()
      modalStack.push(this)
    } else if (this.#machine.state === 'closed' && dialog.open) {
      this.#leaveModalStack()
      dialog.close()
    }
  }

  #leaveModalStack(): void {
    const index = modalStack.indexOf(this)
    if (index >= 0) modalStack.splice(index, 1)
  }

  #restoreKeptFocus(): void {
    const element =
      this.#keepFocus ??
      (this.#keepContainerFocus ? this.querySelector<HTMLElement>(':scope > [data-fcs-container]') : null)
    this.#keepFocus = null
    this.#keepContainerFocus = false
    // An opening places focus itself.
    if (element?.isConnected && !this.#focusRequested && this.#machine.isOpen) element.focus()
  }

  #moveInitialFocus(): void {
    const dialog = this.#dialog
    if (!dialog || this.#machine.state === 'submitting' || !this.#machine.isOpen) return
    const target = initialFocusTarget(dialog, this.#region('content'))
    ;(target ?? dialog).focus()
  }

  /** Only focus that the restart took away is moved, and never from outside (§8.1). */
  #moveRestartFocus({ element, inside, parked }: { element: Element | null; inside: boolean; parked: boolean }): void {
    if (!inside || (!parked && element?.isConnected) || !this.#machine.isOpen) return
    const container = this.querySelector<HTMLElement>(':scope > [data-fcs-container]')
    if (!container) return
    const active = activeElement()
    if (active && active !== document.body && !contains(this, active)) return
    ;(initialFocusTarget(container, this.#region('content')) ?? container).focus()
  }

  #syncLock(): void {
    const form = this.#form
    if (!form) return
    const dialog = this.#dialog
    if (this.#machine.state === 'submitting') {
      // The notifications region stays readable; named controls in it are still locked one by one.
      const regions = [this.#region('content')].filter((r) => r !== null)
      this.#lock.apply(form, regions)
      const focused = this.#submitFocus
      if (!dialog || !focused) return
      const active = activeElement()
      const lost =
        !active ||
        !contains(dialog, active) ||
        !!active.closest('[inert]') ||
        active.matches(':disabled')
      if (lost) dialog.focus()
    } else {
      this.#lock.release()
      const focused = this.#submitFocus
      if (!focused || this.#machine.state !== 'idle') return
      this.#submitFocus = null
      const active = activeElement()
      if (focused.isConnected && (!active || active === dialog)) focused.focus()
    }
  }

  #runExit(): void {
    const token = this.#exitToken
    this.#runningExit = token
    const finish = () => {
      if (token === this.#exitToken) this.#machine.exitFinished()
    }
    const dialog = this.#dialog
    if (!dialog) {
      setTimeout(finish) // inline: no transition, but still asynchronous (A-12)
      return
    }
    dialog.getBoundingClientRect() // flush styles so that the transition exists
    void Promise.allSettled(dialog.getAnimations().map((animation) => animation.finished)).then(finish)
  }

  #watchRegions(): void {
    const observer = this.#resizeObserver
    if (!observer) return
    for (const name of ['header', 'content', 'notifications', 'footer']) {
      const region = this.#region(name)
      if (!region) continue
      observer.observe(region)
      for (const child of region.children) observer.observe(child)
    }
    this.#markScrollRegions()
  }

  /** A region that scrolls and has nothing focusable is made keyboard-scrollable (§8.1). */
  #markScrollRegions(): void {
    for (const name of ['header', 'content', 'notifications', 'footer']) {
      const region = this.#region(name)
      if (!region) continue
      const scrolls =
        (region.scrollHeight > region.clientHeight || region.scrollWidth > region.clientWidth) &&
        /auto|scroll/.test(getComputedStyle(region).overflow)
      if (scrolls && tabbables(region).length === 0) region.setAttribute('tabindex', '0')
      else region.removeAttribute('tabindex')
    }
  }

  // ── Events ───────────────────────────────────────────────────────────

  readonly #onSubmitEvent = (event: Event) => {
    if (event.target !== event.currentTarget) return
    event.preventDefault() // in every state (spec §8, Native Submission)
    if (this.#machine.state !== 'idle') return
    const active = activeElement()
    this.#submitFocus = active && contains(this, active) ? active : null
    const { submitter } = event as SubmitEvent
    this.#lastSubmitter = submitter
    this.#machine.submit(submitter)
  }

  /** An event from the form, or from a control the form owns (A-19). */
  #concernsForm(event: Event): boolean {
    const form = this.#form
    if (!form) return false
    const path = event.composedPath()
    return path.includes(form) || (path[0] as Partial<HTMLInputElement>).form === form
  }

  readonly #onValueEvent = (event: Event) => {
    if (this.#concernsForm(event)) this.#machine.valuesChanged()
  }

  readonly #onReset = (event: Event) => {
    // Values are restored after dispatch, so read them in a later task.
    if (this.#concernsForm(event)) setTimeout(() => this.#machine.valuesChanged(), 0)
  }

  readonly #onDocumentKeydown = (event: KeyboardEvent) => {
    const dialog = this.#dialog
    if (event.key !== 'Escape' || !dialog?.open) return
    const path = event.composedPath()
    const nearest = path.findIndex((node) => node instanceof HTMLDialogElement)
    const inside = path[nearest] === dialog
    // With focus lost to the page, the topmost modal container takes the key.
    const orphaned =
      (path[0] === document.body || path[0] === document.documentElement) && modalStack.at(-1) === this
    if (!inside && !orphaned) return
    // Escape that belongs to something inside is not a close request (A-30).
    if (inside && path.slice(0, nearest).some((n) => n instanceof Element && n.matches(':popover-open'))) {
      return
    }
    if (event.defaultPrevented) return
    event.preventDefault() // blocks the dialog's own dismissal
    if (event.isComposing || event.repeat) return
    this.#machine.requestClose('escape' satisfies RequestReason)
  }

  /** Keeps Tab inside a modal dialog (A-32). */
  readonly #onDialogKeydown = (event: KeyboardEvent) => {
    const dialog = event.currentTarget as HTMLDialogElement
    if (event.key !== 'Tab' || event.defaultPrevented) return
    if (event.composedPath().find((node) => node instanceof HTMLDialogElement) !== dialog) return
    const stops = tabbables(dialog)
    const first = stops[0]
    const last = stops.at(-1)
    if (!first || !last) {
      event.preventDefault()
      return
    }
    const active = activeElement()
    const sameStop = (stop: HTMLElement) =>
      active === stop ||
      (active instanceof HTMLInputElement &&
        stop instanceof HTMLInputElement &&
        active.type === 'radio' &&
        stop.type === 'radio' &&
        active.name === stop.name)
    if (event.shiftKey && (active === dialog || sameStop(first))) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && sameStop(last)) {
      event.preventDefault()
      first.focus()
    }
  }

  readonly #onCancel = (event: Event) => {
    if (event.target === event.currentTarget) event.preventDefault()
  }

  /** The dialog was closed by something else; the consumer has not closed it, so show it again. */
  readonly #onClose = (event: Event) => {
    if (event.target === event.currentTarget) this.requestUpdate()
  }

  #isOnBackdrop(event: MouseEvent): boolean {
    if (event.target !== event.currentTarget) return false
    const box = (event.currentTarget as HTMLElement).getBoundingClientRect()
    const { clientX: x, clientY: y } = event
    return x < box.left || x > box.right || y < box.top || y > box.bottom
  }

  readonly #onPointerdown = (event: PointerEvent) => {
    this.#pressedOutside = event.button === 0 && this.#isOnBackdrop(event)
  }

  readonly #onClick = (event: MouseEvent) => {
    const pressed = this.#pressedOutside
    this.#pressedOutside = false
    if (!pressed || !this.#isOnBackdrop(event)) return
    event.preventDefault()
    this.#machine.requestClose('outside')
  }
}
