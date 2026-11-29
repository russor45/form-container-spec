/** The Vue adapter around the lifecycle machine: reactivity, scheduling and DOM wiring. */
import {
  computed,
  nextTick,
  onBeforeUnmount,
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
import { devWarn, isDev } from '../../../../utils/dev.js'
import { checkConsumerMarkup } from '../core/devChecks.js'
import { getAutofocusTarget, getInitialFocusTarget } from '../core/focus.js'
import { collectFormValues } from '../core/formValues.js'
import { claimId } from '../core/ids.js'
import { resolveLabels } from '../core/labels.js'
import { createFormContainerMachine, type MachineSnapshot } from '../core/machine.js'
import { isPosition, resolveEffectivePosition } from '../core/positions.js'
import type { CloseReason, FormContainerProps, FormContainerSlotProps, Position } from '../types.js'
import { contextKey, internalsKey, type FormContainerInternals } from './context.js'
import { useMobileViewport } from './useMobileViewport.js'

export type ResolvedProps = FormContainerProps &
  Required<
    Pick<
      FormContainerProps,
      | 'footerPlacement'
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
  const containerElement = (): HTMLElement | null => form.value?.parentElement ?? null

  let pendingReady: { openingId: number, run: () => void } | null = null

  function runWhenReady(): void {
    if (!pendingReady || !form.value || formOpening !== pendingReady.openingId) return
    const { run } = pendingReady
    pendingReady = null
    void nextTick(run)
  }

  function moveFocus(): void {
    const container = containerElement()
    if (!container) return
    if (!positioned.value) {
      // Inline forms never take focus, except for an element the consumer marked `autofocus`.
      if (regions.content) getAutofocusTarget(regions.content)?.focus()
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
      callOnSubmit: (data) => props.onSubmit(data),
      closeStartHandler: () => props.onCloseStart,
      captureValues: () => (form.value ? collectFormValues(form.value) : null),
      afterRender: (fn) => void nextTick(fn),
      whenContentReady: (run) => {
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
    },
    {
      closeOnSuccess: () => props.closeOnSuccess,
      preventCloseWhenDirty: () => props.preventCloseWhenDirty,
      debounceMs: () => props.debounceMs,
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
    if (!mounted) completeExit()
  }

  machine.mount(props.open)
  watch(
    () => props.open,
    (open) => {
      machine.setOpen(open)
      if (open) return
      // Inline has no exit transition, and a surface that never rendered has none to finish.
      void nextTick(() => {
        if (!surfaceMounted) machine.exitComplete()
      })
    },
  )
  watch(positioned, () => {
    if (snapshot.state !== 'closed') {
      devWarn('Changing between inline and positioned while open remounts the form and loses its values.')
    }
  })
  onBeforeUnmount(() => machine.unmount())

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

  // ── State exposed to the consumer and to slots (§7, §11) ─────────────
  const descriptions = ref(0)
  const isDirty = computed(() => snapshot.isDirty)
  const isSubmitting = computed(() => snapshot.isSubmitting)
  const submitResult = computed(() => snapshot.submitResult)
  const state = computed(() => snapshot.state)
  const resetDirtyBaseline = (): void => machine.resetDirtyBaseline()
  const requestClose: FormContainerSlotProps['requestClose'] = (reason) => machine.requestClose(reason)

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
      machine.submit()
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
    },
  }
}
