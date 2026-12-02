/** The container and its state machine (§8). */
import { NgTemplateOutlet } from '@angular/common'
import {
  afterRenderEffect,
  ApplicationRef,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  DestroyRef,
  DOCUMENT,
  ElementRef,
  ErrorHandler,
  forwardRef,
  inject,
  input,
  isDevMode,
  output,
  signal,
  untracked,
  viewChild,
  ViewEncapsulation,
  type AfterViewInit,
  type OnChanges,
  type SimpleChanges,
} from '@angular/core'
import { FCS_CONFIG } from './config'
import { isEscapeCloseRequest } from './escape'
import { activeElement, wrapTab } from './focus'
import { sameValues, snapshot, submitData, type FormSnapshot } from './form-values'
import { nextId } from './ids'
import { defaultMessages, type Messages } from './messages'
import { effectivePosition, injectIsMobile, isPosition, mixes } from './position'
import { Presentation, type PlacementChange } from './presentation'
import { interpretOutcome, isThenable } from './results'
import { ScrollRegion } from './scroll-region'
import { FCS_OWNER, FcsContent, FcsFooter, FcsHeader, FcsNotifications, type FcsSlotContext } from './slots'
import { DirtyNotifier, InactivityTimer } from './timers'
import type * as T from './types'

/** The states of §8. */
type Phase = 'closed' | 'idle' | 'submitting' | 'confirmingClose' | 'closing'

/** Focus work owed after the next render. */
type FocusPlan = { kind: 'open' } | { kind: 'restart'; focused: HTMLElement | null; elsewhere: HTMLElement | null }

/** A boolean input that stays `undefined` when not given, so that its default applies. */
const optionalBoolean = (value: boolean | string | null | undefined): boolean | undefined =>
  value === undefined || value === null ? undefined : booleanAttribute(value)

@Component({
  selector: 'fcs-form-container',
  exportAs: 'fcsFormContainer',
  imports: [NgTemplateOutlet, ScrollRegion],
  providers: [{ provide: FCS_OWNER, useExisting: forwardRef(() => FcsFormContainer) }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  templateUrl: './form-container.html',
  styleUrl: './form-container.css',
  host: {
    // The `title` input would otherwise leave a tooltip over the whole container.
    '[attr.title]': 'null',
    '[attr.data-position]': 'effectivePosition()',
    '[attr.data-state]': 'phase()',
  },
})
export class FcsFormContainer implements OnChanges, AfterViewInit {
  readonly position = input.required<T.FcsPosition>()
  /** Controlled by the consumer. The container never changes its own visibility. */
  readonly open = input.required<boolean, boolean | string>({ transform: booleanAttribute })
  readonly title = input<string>()
  /** A change while open restarts the container (§8, #14). */
  readonly formKey = input<string | number>()
  readonly mobilePosition = input<T.FcsPosition>()
  readonly footerPlacement = input<T.FooterPlacement>()
  readonly closeOnSuccess = input(undefined, { transform: optionalBoolean })
  readonly preventCloseWhenDirty = input(undefined, { transform: optionalBoolean })
  /**
   * Whether the browser checks constraint attributes before submitting. `false` sets `novalidate`
   * on the form, for consumers that validate in script (§8, Native Submission). Defaults to `true`.
   */
  readonly nativeValidation = input(undefined, { transform: optionalBoolean })
  readonly dirtyInactivityMs = input<number>()
  /** Accepted for the contract. Content is never rendered before the first opening, whatever this says. */
  readonly lazy = input(undefined, { transform: optionalBoolean })
  readonly debounceMs = input<number>()

  /** `onSubmit`. */
  readonly submitHandler = input.required<T.SubmitHandler>()
  /** `onCloseStart`. */
  readonly closeStartHandler = input<T.CloseStartHandler>()
  /** `onDirtyInactivity`. Providing it, with `dirtyInactivityMs`, turns dirty inactivity on. */
  readonly dirtyInactivityHandler = input<T.DirtyInactivityHandler>()

  /** The reason of an `onOpenChange(false)`, emitted just before `openChange`. */
  readonly closeRequest = output<T.CloseRequest>()
  /** `onOpenChange`: only ever `false`. */
  readonly openChange = output<boolean>()
  /** `onDirtyChange`, debounced. */
  readonly dirtyChange = output<boolean>()
  /** `onCloseComplete`. */
  readonly closeComplete = output<void>()

  private readonly dirtyState = signal(false)
  private readonly submittingState = signal(false)
  private readonly resultState = signal<T.SubmitResult | null>(null)

  readonly isDirty = this.dirtyState.asReadonly()
  readonly isSubmitting = this.submittingState.asReadonly()
  readonly submitResult = this.resultState.asReadonly()

  private readonly config = inject(FCS_CONFIG)
  private readonly appRef = inject(ApplicationRef)
  private readonly errors = inject(ErrorHandler)
  private readonly document = inject(DOCUMENT)

  protected readonly labels = this.config.labels
  private readonly id = nextId()
  readonly formId = `${this.id}-form`
  readonly titleId = `${this.id}-title`

  private readonly isMobile = injectIsMobile(this.config.mobileBreakpoint)
  /** The last valid `position`, or `center` if there has been none. */
  private readonly validPosition = signal<T.FcsPosition>('center')
  protected readonly effectivePosition = computed(() =>
    effectivePosition(this.validPosition(), this.mobilePosition(), this.isMobile()),
  )
  protected readonly heading = computed(() => (this.title()?.trim() ? this.title()! : this.labels.title))

  protected readonly phase = signal<Phase>('closed')
  protected readonly rendered = computed(() => this.phase() !== 'closed')
  /** Counts openings and restarts. Slot content is re-created for each. */
  protected readonly epoch = signal(0)
  protected readonly messages = signal<Messages | null>(null)

  private readonly contentSlots = contentChildren(FcsContent, { descendants: true })
  private readonly headerSlots = contentChildren(FcsHeader, { descendants: true })
  private readonly footerSlots = contentChildren(FcsFooter, { descendants: true })
  private readonly notificationsSlots = contentChildren(FcsNotifications, { descendants: true })
  protected readonly contentSlot = computed(() => this.contentSlots().find((slot) => slot.owner === this))
  protected readonly headerSlot = computed(() => this.headerSlots().find((slot) => slot.owner === this))
  protected readonly footerSlot = computed(() => this.footerSlots().find((slot) => slot.owner === this))
  protected readonly notificationsSlot = computed(() =>
    this.notificationsSlots().find((slot) => slot.owner === this),
  )

  private readonly dialogRef = viewChild.required<ElementRef<HTMLDialogElement>>('dialog')
  private readonly inlineRef = viewChild.required<ElementRef<HTMLElement>>('inline')
  private readonly surfaceRef = viewChild.required<ElementRef<HTMLElement>>('surface')
  private readonly formRef = viewChild.required<ElementRef<HTMLFormElement>>('form')
  private readonly contentRef = viewChild.required<ElementRef<HTMLElement>>('content')
  private view: Presentation | undefined

  private readonly slotData = computed((): T.FcsSlotData => ({
    formId: this.formId,
    titleId: this.titleId,
    isDirty: this.isDirty(),
    isSubmitting: this.isSubmitting(),
    submitResult: this.submitResult(),
    ...this.actions,
  }))
  protected readonly context = computed((): FcsSlotContext => ({ ...this.slotData(), $implicit: this.slotData() }))
  private readonly actions = {
    resetDirtyBaseline: () => this.resetDirtyBaseline(),
    requestClose: (reason: T.ActionCloseReason) => this.requestClose(reason),
    retry: () => this.retry(),
    restart: () => this.restart(),
  }

  private baseline: FormSnapshot | null = null
  /** The epoch whose opening baseline is still to be captured. */
  private captureDue: number | null = null
  private submissions = 0
  /** The current submission (§8, Submission Tracking). */
  private currentSubmission: number | null = null
  private lastSubmitter: HTMLElement | null = null
  private confirmations = 0
  private currentConfirmation: number | null = null
  private exit = 0
  private exitStarted = false
  private opener: HTMLElement | null = null
  private focusPlan: FocusPlan | null = null
  /** The element focused when the submission started, to return to. */
  private focusBeforeSubmit: HTMLElement | null = null
  private pressedOutside = false
  private destroyed = false

  private readonly notifier = new DirtyNotifier((isDirty) => {
    if (!this.destroyed) this.dirtyChange.emit(isDirty)
  })
  private readonly inactivity = new InactivityTimer(() => this.callInactivityHandler())

  constructor() {
    afterRenderEffect({
      write: () => {
        this.phase()
        this.effectivePosition()
        this.epoch()
        untracked(() => this.sync())
      },
    })

    // Focus can fall to the body while a modal is open; Escape still belongs to the topmost one.
    const onBodyKeydown = (event: KeyboardEvent): void => {
      const { body, documentElement } = this.document
      const onBody = event.target === body || event.target === documentElement
      if (onBody && this.view?.isTopmostModal) this.onKeydown(event)
    }
    this.document.addEventListener('keydown', onBodyKeydown)

    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true
      this.document.removeEventListener('keydown', onBodyKeydown)
      this.notifier.cancel()
      this.inactivity.stop()
      this.view?.forget()
    })
  }

  ngOnChanges(changes: SimpleChanges<FcsFormContainer>): void {
    if (changes.position || changes.mobilePosition) this.readPositions()
    if ((changes.dirtyInactivityMs || changes.dirtyInactivityHandler) && !this.inactivityDuration()) {
      this.inactivity.stop()
    }

    const phase = this.phase()
    const isOpen = phase !== 'closed' && phase !== 'closing'
    if (changes.open && this.open() && !isOpen) {
      this.enterFromClosed()
    } else if (changes.open && !this.open() && isOpen) {
      this.beginClose()
    } else if (changes.formKey && !changes.formKey.firstChange && isOpen) {
      this.restart()
    }
  }

  ngAfterViewInit(): void {
    this.view = new Presentation(
      this.dialogRef().nativeElement,
      this.inlineRef().nativeElement,
      this.surfaceRef().nativeElement,
      this.contentRef().nativeElement,
    )
    const form = this.formRef().nativeElement
    // Both phases: capture sees events that do not bubble, bubble sees values that content listeners wrote.
    for (const type of ['input', 'change', 'reset']) {
      for (const capture of [true, false]) {
        form.addEventListener(type, (event) => this.onValueEvent(event), { capture })
      }
    }
  }

  // ── Actions (§7) ─────────────────────────────────────────────────────

  /** Recaptures the dirty baseline once pending renders are applied. */
  resetDirtyBaseline(): void {
    untracked(() => {
      const accepts = (): boolean => this.phase() === 'idle' || this.phase() === 'confirmingClose'
      if (accepts()) this.afterPendingRenders(accepts, () => this.recapture())
    })
  }

  requestClose(reason: T.ActionCloseReason): void {
    if (reason === 'cancel' || reason === 'close-button') untracked(() => this.request(reason))
  }

  /** Submits again after a retryable error. */
  retry(): void {
    untracked(() => {
      const result = this.resultState()
      if (this.phase() !== 'idle' || result?.status !== 'error' || result.retryable !== true) return
      const form = this.formRef().nativeElement
      const submitter = this.lastSubmitter
      if (submitter?.isConnected && isSubmitButtonOf(submitter, form)) form.requestSubmit(submitter)
      else form.requestSubmit()
    })
  }

  /** Starts the container over (§8, #14). */
  restart(): void {
    untracked(() => {
      const phase = this.phase()
      if (phase === 'closed' || phase === 'closing') return
      // An opening that has not rendered yet still owes its focus move.
      if (this.focusPlan?.kind !== 'open') {
        const focused = this.view?.focusInside() ?? null
        this.focusPlan = { kind: 'restart', focused, elsewhere: focused ? null : activeElement(this.document) }
      }
      this.initialise()
    })
  }

  // ── Opening and closing ──────────────────────────────────────────────

  /** #1 and #13. */
  private enterFromClosed(): void {
    // The opener is kept across a reopening during the exit.
    if (this.phase() === 'closed') this.opener = activeElement(this.document)
    this.exit++
    this.focusPlan = { kind: 'open' }
    this.initialise()
  }

  /** The actions of #1, shared with a restart, apart from moving focus. */
  private initialise(): void {
    this.currentSubmission = null
    this.currentConfirmation = null
    this.lastSubmitter = null
    this.focusBeforeSubmit = null
    this.inactivity.stop()
    this.notifier.cancel()
    this.submittingState.set(false)
    this.lockContent(false)
    this.baseline = null
    this.dirtyState.set(false)
    this.setResult(null)
    this.epoch.update((epoch) => epoch + 1)
    this.captureDue = this.epoch()
    this.phase.set('idle')
  }

  /** #11. */
  private beginClose(): void {
    this.currentConfirmation = null
    this.captureDue = null
    this.focusPlan = null
    this.notifier.cancel()
    this.inactivity.stop()
    this.exit++
    this.exitStarted = false
    this.phase.set('closing')
  }

  /** #12. */
  private finishExit(exit: number): void {
    if (this.destroyed || exit !== this.exit || this.phase() !== 'closing') return
    const view = this.view!
    const wasModal = view.dialog.open
    const focusElsewhere = activeElement(this.document) !== null && view.focusInside() === null
    this.phase.set('closed')
    this.lockContent(false)
    view.close()
    if (wasModal && !focusElsewhere && this.opener?.isConnected) this.opener.focus()
    this.opener = null
    this.closeComplete.emit()
  }

  /** A close request (§8, Control Model; #3 to #5). */
  private request(reason: Exclude<T.CloseReason, 'success'>): void {
    if (this.phase() !== 'idle') return
    if (this.preventCloseWhenDirty() === true && this.dirtyState()) return
    const handler = this.closeStartHandler()
    if (!handler) {
      this.emitClose(reason)
      return
    }

    this.inactivity.stop()
    this.phase.set('confirmingClose')
    const confirmation = ++this.confirmations
    this.currentConfirmation = confirmation
    const answer = (allowed: boolean): void => {
      // #6 and #7, only for the call that started the current confirmation.
      if (this.destroyed || confirmation !== this.currentConfirmation) return
      this.currentConfirmation = null
      this.phase.set('idle')
      this.startInactivity()
      if (allowed) this.emitClose(reason)
    }
    const failed = (error: unknown): void => {
      this.errors.handleError(error)
      answer(false)
    }
    try {
      const outcome: unknown = handler(reason)
      if (isThenable(outcome)) Promise.resolve(outcome).then((value) => answer(value !== false), failed)
      else answer(outcome !== false)
    } catch (error) {
      failed(error)
    }
  }

  private emitClose(reason: T.CloseReason): void {
    if (this.destroyed) return
    this.closeRequest.emit({ reason })
    // The `closeRequest` listener may have destroyed the container.
    if (!this.destroyed) this.openChange.emit(false)
  }

  // ── Submission (§6, §8) ──────────────────────────────────────────────

  /** #2. */
  protected onSubmit(event: Event): void {
    const form = this.formRef().nativeElement
    // A form of its own inside the content, such as `method="dialog"`, is left alone.
    if (event.target !== form) return
    event.preventDefault()
    if (this.phase() !== 'idle') return

    const submitter = (event as SubmitEvent).submitter
    this.inactivity.stop()
    const data = submitData(form)
    this.focusBeforeSubmit = this.view?.focusInside() ?? null
    this.submittingState.set(true)
    this.setResult(null)
    this.phase.set('submitting')
    this.lastSubmitter = submitter
    const submission = ++this.submissions
    this.currentSubmission = submission

    const failed = (error: unknown): void => {
      if (!this.destroyed) this.errors.handleError(error)
      this.settle(submission, this.failure())
    }
    const settled = (outcome: unknown): void => {
      const result = interpretOutcome(outcome)
      if (result) this.settle(submission, result)
      else failed(new Error('submitHandler returned a value that is not a SubmitResult'))
    }
    try {
      const handler = this.submitHandler()
      const outcome: unknown = handler(data, { submitter })
      if (isThenable(outcome)) {
        // Only an unsettled submission needs the lock: nothing can be typed before a returned value.
        if (this.currentSubmission === submission && this.phase() === 'submitting') this.lockContent(true)
        Promise.resolve(outcome).then(settled, failed)
      } else {
        settled(outcome)
      }
    } catch (error) {
      failed(error)
    }
  }

  private failure(): T.SubmitResult {
    return { status: 'error', errors: { global: [this.labels.failure] } }
  }

  /** #8 to #10, and late or discarded settlements. Never throws. */
  private settle(submission: number, result: T.SubmitResult): void {
    if (this.destroyed || submission !== this.currentSubmission) return
    this.currentSubmission = null
    this.submittingState.set(false)
    this.lockContent(false)
    if (this.phase() !== 'submitting') return

    this.setResult(result)
    this.phase.set('idle')
    if (result.status !== 'success') {
      this.startInactivity()
      return
    }
    const close = this.closeOnSuccess() !== false
    const unmoved = (): boolean => this.phase() === 'idle' && this.submissions === submission
    this.afterPendingRenders(unmoved, () => {
      this.recapture()
      if (close) this.emitClose('success')
    })
  }

  private setResult(result: T.SubmitResult | null): void {
    this.resultState.set(result)
    // Field labels are read from the form, which exists once there can be a result.
    this.messages.set(result && defaultMessages(result, this.formRef().nativeElement, this.labels.failure))
  }

  /** While submitting, `inert` keeps the user out of the values without changing the submit data. */
  private lockContent(locked: boolean): void {
    const view = this.view
    if (!view) return
    if (locked) {
      const focused = view.focusInside()
      if (focused && view.contentHolds(focused)) view.focusContainer()
    }
    this.contentRef().nativeElement.inert = locked
  }

  // ── Dirty tracking (§8) ──────────────────────────────────────────────

  private onValueEvent(event: Event): void {
    // Moving the surface can make the platform report a change that the user did not make just now.
    if (this.view?.moving) return
    if (event.type !== 'reset') {
      this.observe()
      return
    }
    // The values are restored after the event, and the reset can still be cancelled: look in a later task.
    const epoch = this.epoch()
    setTimeout(() => {
      if (epoch === this.epoch()) this.observe()
    }, 0)
  }

  /** An observable value change. */
  private observe(): void {
    const phase = this.phase()
    if (this.destroyed || !this.baseline || phase === 'closed' || phase === 'closing') return
    const isDirty = !sameValues(this.baseline, snapshot(this.formRef().nativeElement))
    if (isDirty !== this.dirtyState()) {
      this.dirtyState.set(isDirty)
      this.notifier.changed(isDirty, Math.max(0, this.debounceMs() ?? 300))
    }
    if (!isDirty) this.inactivity.stop()
    else if (phase === 'idle') this.startInactivity()
  }

  private recapture(): void {
    this.baseline = snapshot(this.formRef().nativeElement)
    this.dirtyState.set(false)
    this.inactivity.stop()
    this.notifier.recaptured()
  }

  /**
   * Runs `capture` once pending renders are applied, including writes the framework itself defers, such as
   * `NgModel`'s. Microtasks run before further user input.
   */
  private afterPendingRenders(stillWanted: () => boolean, capture: () => void): void {
    const epoch = this.epoch()
    const submissions = this.submissions
    const wanted = (): boolean =>
      !this.destroyed && epoch === this.epoch() && submissions === this.submissions && stillWanted()
    queueMicrotask(() => {
      if (!wanted()) return
      this.appRef.tick()
      queueMicrotask(() => {
        if (wanted()) capture()
      })
    })
  }

  // ── Dirty inactivity (§8) ────────────────────────────────────────────

  /** The duration while dirty inactivity is enabled, and otherwise `undefined`. */
  private inactivityDuration(): number | undefined {
    const duration = this.dirtyInactivityMs()
    const enabled = duration !== undefined && Number.isFinite(duration) && duration > 0
    return enabled && this.dirtyInactivityHandler() ? duration : undefined
  }

  /** Starts or restarts the timer, if the form is dirty. */
  private startInactivity(): void {
    const duration = this.inactivityDuration()
    if (duration !== undefined && this.dirtyState()) this.inactivity.start(duration)
  }

  private callInactivityHandler(): void {
    if (this.destroyed || this.inactivityDuration() === undefined) return
    const handler = this.dirtyInactivityHandler()!
    handler()
  }

  // ── Position, presentation and focus ─────────────────────────────────

  private readPositions(): void {
    const position = this.position()
    if (isPosition(position)) this.validPosition.set(position)
    if (!isDevMode()) return

    if (!isPosition(position)) {
      console.warn(`fcs-form-container: "${position}" is not a position; it is ignored.`)
    }
    const mobile = this.mobilePosition()
    if (mobile === undefined) return
    if (!isPosition(mobile)) {
      console.warn(`fcs-form-container: "${mobile}" is not a mobilePosition; it is ignored.`)
    } else if (mixes(untracked(this.validPosition), mobile)) {
      console.warn(
        'fcs-form-container: position and mobilePosition mix "inline" with a positioned value; '
        + 'the default mobile mapping is used.',
      )
    }
  }

  /** The DOM work that follows a render: placement, focus, the opening capture and the exit. */
  private sync(): void {
    const view = this.view
    if (!view) return
    const phase = this.phase()
    const positioned = this.effectivePosition() !== 'inline'
    const change = view.place(positioned, phase !== 'closed')
    this.moveFocus(view, positioned, change)

    if (this.captureDue === this.epoch()) {
      this.captureDue = null
      if (isDevMode() && !this.contentSlot()) {
        console.warn('fcs-form-container: no content. Put the fields in <ng-template fcsContent>.')
      }
      // The opening capture stands even if a submission has already started.
      const epoch = this.epoch()
      queueMicrotask(() => {
        const now = this.phase()
        if (!this.destroyed && epoch === this.epoch() && now !== 'closed' && now !== 'closing') this.recapture()
      })
    }

    if (phase === 'closing' && !this.exitStarted) {
      this.exitStarted = true
      const exit = this.exit
      void view.exitAnimations().then(() => setTimeout(() => this.finishExit(exit), 0))
    }
  }

  private moveFocus(view: Presentation, positioned: boolean, change: PlacementChange | null): void {
    const plan = this.focusPlan
    this.focusPlan = null

    if (plan?.kind === 'open') {
      if (positioned) view.focusInitial()
    } else if (plan?.kind === 'restart') {
      const { focused, elsewhere } = plan
      if (focused) {
        const survived = focused.isConnected && view.holds(focused) && activeElement(this.document) === focused
        if (!survived) view.focusInitial()
      } else {
        // Re-created `autofocus` content must not pull focus in from outside.
        requestAnimationFrame(() => {
          if (!view.focusInside()) return
          if (elsewhere?.isConnected) elsewhere.focus()
          else (activeElement(this.document) as HTMLElement | null)?.blur()
        })
      }
    } else if (change?.becameModal && !change.hadFocus) {
      view.focusInitial()
    } else {
      this.keepFocusThroughSubmission(view)
    }
  }

  /** Holds focus in the container while submitting, and gives it back on returning to `idle`. */
  private keepFocusThroughSubmission(view: Presentation): void {
    const saved = this.focusBeforeSubmit
    if (!saved) return
    const phase = this.phase()
    const active = activeElement(this.document)
    if (phase === 'submitting') {
      // The element may have been removed or disabled by the render that shows the submission.
      if (!active) view.focusContainer()
    } else if (phase === 'idle') {
      this.focusBeforeSubmit = null
      // Not if the user is elsewhere. A modal keeps focus, so there the body means it was only lost.
      if (active ? !view.isContainer(active) : !view.dialog.open) return
      if (saved.isConnected && !view.isContainer(saved)) saved.focus()
      if (!activeElement(this.document)) view.focusContainer()
    }
  }

  // ── Dialog events ────────────────────────────────────────────────────

  protected onKeydown(event: KeyboardEvent): void {
    const view = this.view
    if (!view?.dialog.open) return
    if (event.key === 'Escape') {
      if (isEscapeCloseRequest(event, view.dialog)) this.request('escape')
    } else if (event.key === 'Tab' && !event.defaultPrevented) {
      wrapTab(event, view.dialog)
    }
  }

  protected onDialogCancel(event: Event): void {
    if (event.target === this.view?.dialog) event.preventDefault()
  }

  /** A platform close request that could not be cancelled: the dialog is shown again. */
  protected onDialogClose(event: Event): void {
    const view = this.view
    if (!view || event.target !== view.dialog || this.destroyed) return
    if (this.phase() === 'closed' || this.effectivePosition() === 'inline' || view.dialog.open) return
    view.show()
    if (!view.focusInside()) view.focusInitial()
  }

  protected onPointerDown(event: PointerEvent): void {
    this.pressedOutside = event.button === 0 && this.isOnBackdrop(event)
  }

  /** A press and a release on the backdrop. */
  protected onClick(event: MouseEvent): void {
    const outside = this.pressedOutside && this.isOnBackdrop(event)
    this.pressedOutside = false
    if (outside) this.request('outside')
  }

  private isOnBackdrop(event: MouseEvent): boolean {
    const dialog = this.view?.dialog
    if (!dialog || event.target !== dialog) return false
    const { left, right, top, bottom } = dialog.getBoundingClientRect()
    const { clientX: x, clientY: y } = event
    return x < left || x > right || y < top || y > bottom
  }
}

function isSubmitButtonOf(element: HTMLElement, form: HTMLFormElement): boolean {
  const submits =
    (element instanceof HTMLButtonElement && element.type === 'submit')
    || (element instanceof HTMLInputElement && (element.type === 'submit' || element.type === 'image'))
  return submits && (element as HTMLButtonElement).form === form
}
