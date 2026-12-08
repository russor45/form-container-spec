/** The Vue adapter around the lifecycle machine: reactivity, scheduling and DOM wiring. */
import {
  computed,
  getCurrentInstance,
  nextTick,
  onBeforeMount,
  onBeforeUnmount,
  onMounted,
  onUnmounted,
  provide,
  reactive,
  readonly,
  ref,
  shallowReactive,
  shallowRef,
  useId,
  watch,
  type Slots,
} from 'vue'
import { devWarn, isDev } from './dev.js'
import { checkConsumerMarkup } from './devChecks.js'
import { getAutofocusTarget, getInitialFocusTarget } from './focus.js'
import {
  cloneValues,
  collectFormValues,
  structuredEqual,
  toSubmitData,
  valuesEqual as entriesEqual,
  type FormEntries,
} from './formValues.js'
import { claimId } from './ids.js'
import { isTimerDuration } from './inactivityTimer.js'
import { resolveLabels } from './labels.js'
import { createFormContainerMachine, type EntryKind, type MachineSnapshot } from './machine.js'
import { isPosition, resolveEffectivePosition } from './positions.js'
import type {
  CloseReason,
  FormContainerProps,
  FormContainerSlotProps,
  Position,
  SubmitData,
} from './types.js'
import { contextKey, internalsKey, type FormContainerInternals } from './context.js'
import { useMobileViewport } from './useMobileViewport.js'

export type ResolvedProps = FormContainerProps<SubmitData> &
  Required<
    Pick<
      FormContainerProps,
      | 'footerPlacement'
      | 'nativeValidation'
      | 'closeOnSuccess'
      | 'preventCloseWhenDirty'
      | 'debounceMs'
      | 'titleLevel'
      | 'mobileBreakpoint'
    >
  >

export interface FormContainerEvents {
  openChange(reason: CloseReason): void
  dirtyChange(isDirty: boolean): void
  closeComplete(): void
}

export function useFormContainer(props: ResolvedProps, events: FormContainerEvents, slots: Slots) {
  const claim = claimId(useId()!)
  const formId = `${claim.id}-form`
  const titleId = `${claim.id}-title`
  const descriptionId = `${claim.id}-description`
  onUnmounted(claim.release)

  const labels = computed(() => resolveLabels(props.labels))
  const title = computed(() => (props.title?.trim() ? props.title : labels.value.title))

  // ── Position (§3, §5) ────────────────────────────────────────────────
  const position = computed<Position>((previous) =>
    isPosition(props.position) ? props.position : (previous ?? 'center'))
  const isMobile = useMobileViewport(() => props.mobileBreakpoint)
  const resolved = computed(() => resolveEffectivePosition(position.value, props.mobilePosition, isMobile.value))
  const effectivePosition = computed(() => resolved.value.effective)
  const positioned = computed(() => effectivePosition.value !== 'inline')

  watch(
    () => props.position,
    (value) => {
      if (!isPosition(value)) devWarn(`Invalid position "${String(value)}"; it is ignored.`)
    },
    { immediate: true },
  )
  watch(
    () => resolved.value.issue,
    (issue) => {
      if (issue === 'mixed') {
        devWarn('position and mobilePosition mix inline with a positioned value; the default mapping is used.')
      } else if (issue === 'invalid-mobile') {
        devWarn(`Invalid mobilePosition "${String(props.mobilePosition)}"; the default mapping is used.`)
      }
    },
    { immediate: true },
  )

  // ── DOM elements ─────────────────────────────────────────────────────
  const form = shallowRef<HTMLFormElement | null>(null)
  let formOpening = 0
  const regions: Record<'header' | 'content' | 'footer', HTMLElement | null> = {
    header: null,
    content: null,
    footer: null,
  }
  /** The dialog (positioned) or wrapper (inline) that holds the regions. */
  const containerElement = (): HTMLElement | null => {
    if (!form.value) return null
    const surface = element.value
    return surface?.contains(form.value)
      ? (surface.parentElement?.parentElement ?? null)
      : form.value.parentElement
  }

  // ── The surface (§10.1) ──────────────────────────────────────────────
  // One element holds the regions for the life of the component, and moves between shells.
  const element = shallowRef<HTMLElement | null>(null)
  const createSurface = (): void => {
    const created = document.createElement('div')
    created.className = 'contents'
    created.dataset.fcSurface = ''
    element.value = created
  }
  // Neither hook runs on the server. Hydration must first produce the server's markup, without a
  // surface; only while hydrating does Vue give a component its element before setup.
  const hydrating = Boolean(getCurrentInstance()!.vnode.el)
  onBeforeMount(() => {
    if (!hydrating) createSurface()
  })
  onMounted(() => {
    if (!element.value) createSurface()
  })
  /** What had focus in the surface when it left a shell. */
  let keptFocus: HTMLElement | null = null
  /** Set when the surface leaves a shell; whether the shell itself had focus, as while submitting. */
  let leaving: { shellFocused: boolean } | null = null

  function attach(host: HTMLElement): void {
    const surface = element.value
    if (!surface) return
    host.appendChild(surface)
    const target = keptFocus
    keptFocus = null
    if (target && surface.contains(target)) target.focus()
    runWhenReady()
    const left = leaving
    leaving = null
    // A change of shell while open, not an opening: the regions came along.
    if (!left || !form.value || !surface.contains(form.value) || !isOpen()) return
    if (host.parentElement?.contains(document.activeElement)) return
    // A modal takes focus even if it was elsewhere; an inline form only keeps what it had.
    if (positioned.value) moveFocus()
    else if (left.shellFocused) host.parentElement?.focus()
  }

  function detach(): void {
    const active = document.activeElement
    if (active instanceof HTMLElement && element.value?.contains(active)) keptFocus = active
    leaving = { shellFocused: active !== null && active === element.value?.parentElement?.parentElement }
  }

  let pendingReady: { openingId: number, run: () => void } | null = null

  function runWhenReady(): void {
    // Focus cannot move to a form that is not in the document yet.
    if (!pendingReady || !form.value?.isConnected || formOpening !== pendingReady.openingId) return
    const { run } = pendingReady
    pendingReady = null
    void nextTick(run)
  }

  // ── Restart (§8, #14) ────────────────────────────────────────────────
  /** The `formKey` of the current opening or restart. */
  let keyAtStart = props.formKey
  /** Where focus was when a restart began, until focus has been dealt with. */
  let restartFocus: {
    element: Element | null
    inside: boolean
    /** The container held focus because the content was locked. */
    parked: boolean
  } | null = null

  function restarting(): void {
    focusToRestore = null
    // An earlier restart that has not moved focus yet knows where it really was.
    if (restartFocus) return
    const container = containerElement()
    const element = document.activeElement
    restartFocus = {
      element,
      inside: Boolean(container?.contains(element)),
      parked: element === container && snapshot.state === 'submitting',
    }
  }

  function moveFocus(kind: EntryKind = 'opening'): void {
    const restarted = restartFocus
    restartFocus = null
    const container = containerElement()
    if (!container) return
    if (kind === 'restart') {
      // Only focus that the restart took away is moved, and never from outside the container.
      if (!restarted?.inside || (!restarted.parked && restarted.element?.isConnected)) return
      const active = document.activeElement
      if (active !== document.body && !container.contains(active)) return
    } else if (!positioned.value) {
      // Inline forms never take focus, except for an element the consumer marked `autofocus`.
      if (regions.content) getAutofocusTarget(regions.content)?.focus()
      return
    } else if (!trapReady) {
      // The positioned shell's focus trap is not active yet; see `focusReady`.
      focusOnTrapReady = true
      return
    }
    const target = getInitialFocusTarget(container, regions.content)
    target.focus()
    if (document.activeElement !== target) container.focus()
  }

  function runDevChecks(): void {
    if (!isDev()) return
    checkConsumerMarkup({ ...regions, form: form.value, titleId, hasHeaderSlot: Boolean(slots.header) })
  }

  // ── Value source (spec §6, Custom Form Values) ───────────────────────
  /** The values are read from the `<form>`, or from the consumer's `getValues`. */
  type ValueSource = { getValues: () => SubmitData } | null
  const currentSource = (): ValueSource => (props.getValues ? { getValues: props.getValues } : null)
  /** The source in effect at the last baseline capture, kept until the next one. */
  let source = currentSource()

  function captureValues(purpose: 'baseline' | 'current' | 'submit'): unknown {
    const reading = purpose === 'baseline' ? currentSource() : source
    let values: unknown
    if (!reading) values = form.value ? collectFormValues(form.value) : null
    // Submit data is the value as returned; anything kept is a copy the consumer cannot change.
    else values = purpose === 'submit' ? reading.getValues() : cloneValues(reading.getValues())
    // A new source takes over only once a baseline has been read from it: a throw keeps the old one.
    source = reading
    return values
  }

  function compareValues(baseline: unknown, current: unknown): boolean {
    const custom = props.valuesEqual
    if (source) return custom ? custom(baseline as SubmitData, current as SubmitData) : structuredEqual(baseline, current)
    const [a, b] = [baseline as FormEntries, current as FormEntries]
    return custom ? custom(toSubmitData(a), toSubmitData(b)) : entriesEqual(a, b)
  }

  const submitData = (values: unknown): SubmitData =>
    source ? (values as SubmitData) : toSubmitData((values ?? []) as FormEntries)

  /** The submitter of the latest submission, for `retry`. */
  let lastSubmitter: HTMLElement | null = null

  // ── Lifecycle (§8) ───────────────────────────────────────────────────
  const snapshot = shallowReactive<MachineSnapshot>({
    state: 'closed',
    isDirty: false,
    isSubmitting: false,
    submitResult: null,
    openingId: 0,
  })

  const machine = createFormContainerMachine(
    {
      emitOpenChange: events.openChange,
      emitDirtyChange: events.dirtyChange,
      emitCloseComplete: events.closeComplete,
      callOnSubmit: (data, details) => props.onSubmit(data, details),
      closeStartHandler: () => props.onCloseStart,
      dirtyInactivityHandler: () => props.onDirtyInactivity,
      captureValues,
      compareValues,
      toSubmitData: submitData,
      afterRender: (fn) => void nextTick(fn),
      whenContentReady: (run) => {
        keyAtStart = props.formKey
        pendingReady = {
          openingId: snapshot.openingId,
          run: () => {
            run()
            runDevChecks()
          },
        }
        // A form from this opening may already be in place.
        runWhenReady()
      },
      moveFocus,
      restarting,
    },
    {
      closeOnSuccess: () => props.closeOnSuccess,
      preventCloseWhenDirty: () => props.preventCloseWhenDirty,
      debounceMs: () => props.debounceMs,
      dirtyInactivityMs: () => props.dirtyInactivityMs,
      genericError: () => labels.value.genericError,
    },
    snapshot,
  )

  /** Whether a positioned surface is rendered, and will therefore report the end of its exit. */
  let surfaceMounted = false

  function completeExit(): void {
    void nextTick(() => machine.exitComplete())
  }

  function setSurfaceMounted(mounted: boolean): void {
    surfaceMounted = mounted
    // A newly mounted positioned shell has a trap that is not active until `focusReady`. A focus
    // move may already be waiting for it: the surface is attached before this runs.
    trapReady = false
    if (!mounted) {
      focusOnTrapReady = false
      completeExit()
    }
  }

  // ── Initial focus and the positioned shell's focus trap ──────────────
  /**
   * Whether the positioned shell's focus trap is active. Until then a menu or popover the container
   * was opened from may still trap focus, and focus moved into the container would be pulled back.
   */
  let trapReady = false
  /** An opening's focus move waits for the trap. */
  let focusOnTrapReady = false

  function focusReady(): void {
    trapReady = true
    if (!focusOnTrapReady) return
    focusOnTrapReady = false
    if (isOpen()) moveFocus('opening')
  }

  // ── Focus return (§8.1) ──────────────────────────────────────────────
  /** What had focus when the container opened (#1), kept across a reopening (#13). */
  let opener: Element | null = props.open && typeof document !== 'undefined' ? document.activeElement : null

  const isOpen = (): boolean => snapshot.state !== 'closing' && snapshot.state !== 'closed'

  function returnFocus(): void {
    // A task later, when the surface has left the document.
    setTimeout(() => {
      if (isOpen()) return
      const active = document.activeElement
      // Leave focus alone if something else has taken it since.
      if (opener instanceof HTMLElement && opener.isConnected && (!active || active === document.body)) {
        opener.focus()
      }
    }, 0)
  }

  machine.mount(props.open)
  // One watcher for both, so that `open` is applied before a key that changed with it.
  watch(
    [() => props.open, () => props.formKey],
    ([open], [wasOpen]) => {
      if (open === wasOpen) {
        // A change that came with an opening has been taken in by it, so it is not a restart.
        if (!Object.is(props.formKey, keyAtStart)) machine.restart()
        return
      }
      // Read before the content of this opening is rendered.
      if (open && snapshot.state === 'closed') {
        opener = document.activeElement
        keptFocus = null
        leaving = null
      }
      machine.setOpen(open)
      if (open) return
      // Inline has no exit transition, and a surface that never rendered has none to finish.
      void nextTick(() => {
        if (!surfaceMounted) machine.exitComplete()
      })
    },
  )
  // Disabling dirty inactivity stops a running timer (§8, Dirty Inactivity).
  watch(
    () => isTimerDuration(props.dirtyInactivityMs) && Boolean(props.onDirtyInactivity),
    () => machine.syncDirtyInactivity(),
  )
  onBeforeUnmount(() => machine.unmount())
  // Changes to reactive supplied values are value changes too (spec §8: detected by the
  // implementation). Re-reading values that did not change is not activity, hence the recheck.
  // Through the machine, so changes that a restart itself causes are ignored like DOM events (VV-13).
  watch(
    () => {
      try {
        return props.getValues?.()
      } catch {
        // Reported when the machine reads the values.
        return undefined
      }
    },
    () => machine.recheckDirty(),
    { deep: true, flush: 'sync' },
  )

  // ── Editing during submission (§8) ───────────────────────────────────
  const locked = computed(() => snapshot.state === 'submitting')
  let focusToRestore: HTMLElement | null = null

  // Runs before the render that makes the content inert, while focus is still there.
  watch(locked, (isLocked) => {
    if (!isLocked) return
    const active = document.activeElement
    if (active instanceof HTMLElement && regions.content?.contains(active)) {
      focusToRestore = active
      containerElement()?.focus()
    }
  })
  // Runs after the render that removes `inert`.
  watch(
    locked,
    (isLocked) => {
      if (isLocked) return
      const target = focusToRestore
      focusToRestore = null
      if (snapshot.state !== 'idle' || !target?.isConnected) return
      const active = document.activeElement
      // Leave focus alone if the user moved it while waiting.
      if (active === containerElement() || active === document.body) target.focus()
    },
    { flush: 'post' },
  )

  // ── Retrying (§7) ────────────────────────────────────────────────────
  function retry(): void {
    const target = form.value
    const result = snapshot.submitResult
    if (snapshot.state !== 'idle' || result?.status !== 'error' || result.retryable !== true || !target) return
    // A retry control among the messages goes away with the result, so focus leaves it first.
    const notifications = target.querySelector(':scope > [data-fc-region="notifications"]')
    if (notifications?.contains(document.activeElement)) containerElement()?.focus()
    const submitter = lastSubmitter as HTMLButtonElement | null
    if (submitter?.isConnected && submitter.form === target) {
      try {
        target.requestSubmit(submitter)
        return
      } catch {
        // No longer a submit button.
      }
    }
    target.requestSubmit()
  }

  // ── State exposed to the consumer and to slots (§7, §11) ─────────────
  const descriptions = ref(0)
  const isDirty = computed(() => snapshot.isDirty)
  const isSubmitting = computed(() => snapshot.isSubmitting)
  const submitResult = computed(() => snapshot.submitResult)
  const state = computed(() => snapshot.state)
  const resetDirtyBaseline = (): void => machine.resetDirtyBaseline()
  const requestClose: FormContainerSlotProps['requestClose'] = (reason) => machine.requestClose(reason)
  const restart = (): void => machine.restart()
  const notifyValueChange = (): void => machine.notifyValueChange()

  const context = readonly(
    reactive({
      formId,
      titleId,
      descriptionId,
      isDirty,
      isSubmitting,
      submitResult,
      resetDirtyBaseline,
      requestClose,
      retry,
      restart,
      notifyValueChange,
    }),
  ) as Readonly<FormContainerSlotProps>
  provide(contextKey, context)

  const internals: FormContainerInternals = {
    get labels() {
      return labels.value
    },
    get title() {
      return title.value
    },
    get description() {
      return props.description
    },
    get titleLevel() {
      return props.titleLevel
    },
    get positioned() {
      return positioned.value
    },
    get footerPlacement() {
      return props.footerPlacement
    },
    get nativeValidation() {
      return props.nativeValidation
    },
    get locked() {
      return locked.value
    },
    get openingId() {
      return snapshot.openingId
    },
    get hasDescription() {
      return descriptions.value > 0
    },
    form,
    setForm(element, openingId) {
      form.value = element
      formOpening = openingId
      runWhenReady()
    },
    unsetForm(element) {
      if (form.value === element) form.value = null
    },
    setRegion(name, element) {
      regions[name] = element
    },
    registerDescription() {
      descriptions.value++
      return () => {
        descriptions.value--
      }
    },
    handleSubmit(event) {
      if (event.target !== event.currentTarget) return
      // Cancel the native submission in every state (§8, Native Submission).
      event.preventDefault()
      const { submitter } = event as SubmitEvent
      if (snapshot.state === 'idle') lastSubmitter = submitter
      machine.submit(submitter)
    },
    handleValueChange: () => machine.updateDirty(),
    handleReset() {
      const opening = snapshot.openingId
      // The event fires before values are restored, so read them in a later task.
      setTimeout(() => {
        if (snapshot.openingId === opening) machine.updateDirty()
      }, 0)
    },
  }
  provide(internalsKey, internals)

  return {
    context,
    internals,
    machine,
    snapshot,
    effectivePosition,
    positioned,
    setSurfaceMounted,
    surface: {
      element,
      attach,
      detach,
      returnFocus,
      focusReady,
    },
    exposed: {
      isDirty,
      isSubmitting,
      submitResult,
      state,
      effectivePosition,
      formId,
      titleId,
      resetDirtyBaseline,
      requestClose,
      retry,
      restart,
      notifyValueChange,
    },
  }
}
