/** The React adapter around the lifecycle machine: observation, scheduling and DOM wiring. */
import {
  useEffect,
  useId,
  useImperativeHandle,
  useInsertionEffect,
  useLayoutEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react'
import type { FormContainerInternals, FormContainerWiring, RegionName } from './context'
import { devWarn, isDev } from './dev'
import { checkConsumerMarkup } from './dev-checks'
import { getAutofocusTarget, getInitialFocusTarget } from './focus'
import { collectFormValues } from './form-values'
import { claimId } from './ids'
import { resolveLabels } from './labels'
import { isTimerDuration } from './inactivity-timer'
import { createFormContainerMachine, type EntryKind } from './machine'
import { isPosition, resolveEffectivePosition } from './positions'
import { createSnapshotStore } from './store'
import type { FormContainerHandle, FormContainerProps, FormContainerSlotProps, Position } from './types'
import { useMobileViewport } from './use-mobile-viewport'

type OptionalWithDefault =
  | 'footerPlacement'
  | 'closeOnSuccess'
  | 'preventCloseWhenDirty'
  | 'debounceMs'
  | 'titleLevel'
  | 'mobileBreakpoint'

export type ResolvedProps = FormContainerProps & Required<Pick<FormContainerProps, OptionalWithDefault>>

/** What the imperative parts need from the last committed render. */
interface View {
  effectivePosition: Position
  formId: string
  titleId: string
}

/**
 * Everything that lives as long as the component does, outside React's render cycle.
 * `props` and `view` are replaced after each commit.
 */
function createController(initialProps: ResolvedProps, initialView: View, requestRender: (tick: number) => void) {
  let props = initialProps
  let view = initialView
  const store = createSnapshotStore()
  const { snapshot } = store

  // ── Scheduling ───────────────────────────────────────────────────────
  // A task runs after the commit that renders its tick. The tick is a state update made in the
  // same context as the consumer's own pending updates, so that commit includes them (§8, #8).
  let requested = 0
  let queue: Array<{ tick: number; run: () => void }> = []

  function afterRender(run: () => void): void {
    queue.push({ tick: ++requested, run })
    requestRender(requested)
  }

  function drain(rendered: number): void {
    const due = queue.filter((task) => task.tick <= rendered)
    if (!due.length) return
    queue = queue.filter((task) => task.tick > rendered)
    for (const task of due) task.run()
  }

  // ── Hidden trees ─────────────────────────────────────────────────────
  // React also runs effect cleanups when it only hides a tree (`<Activity>`, Suspense). Answers
  // from the consumer that arrive then wait until the tree is shown; after a real unmount they
  // wait for ever, which has no effect.
  let shown = false
  const waiting: Array<() => void> = []

  const untilShown = (): Promise<void> =>
    shown ? Promise.resolve() : new Promise((resolve) => void waiting.push(resolve))

  function holdWhileHidden<T>(answer: T): T | Promise<unknown> {
    const isThenable = typeof (answer as { then?: unknown } | null | undefined)?.then === 'function'
    return isThenable ? Promise.resolve(answer).finally(untilShown) : answer
  }

  // ── DOM elements ─────────────────────────────────────────────────────
  let form: HTMLFormElement | null = null
  let formOpening = 0
  const regions: Record<RegionName, HTMLElement | null> = { header: null, content: null, footer: null }
  /** The dialog (positioned) or wrapper (inline) that holds the regions. */
  const containerElement = (): HTMLElement | null => {
    if (!form) return null
    return surface?.contains(form) ? (surface.parentElement?.parentElement ?? null) : form.parentElement
  }

  // ── The surface (§10.1) ──────────────────────────────────────────────
  // One element holds the regions for the life of the component, and moves between shells.
  const surface = typeof document === 'undefined' ? null : document.createElement('div')
  if (surface) {
    surface.className = 'contents'
    surface.dataset.fcSurface = ''
  }
  /** What had focus in the surface when it left a shell. */
  let keptFocus: HTMLElement | null = null
  /** Set when the surface leaves a shell; whether the shell itself had focus, as while submitting. */
  let leaving: { shellFocused: boolean } | null = null
  const insideEvents = new WeakSet<Event>()

  function attachSurface(host: HTMLElement): void {
    if (!surface) return
    if (surface.parentElement !== host) host.appendChild(surface)
    const target = keptFocus
    keptFocus = null
    if (target && surface.contains(target)) target.focus()
    const left = leaving
    leaving = null
    // A change of shell while open, not an opening: the regions came along.
    if (!left || !form || !surface.contains(form) || !isOpen()) return
    if (host.parentElement?.contains(document.activeElement)) return
    // A modal takes focus even if it was elsewhere; an inline form only keeps what it had.
    if (view.effectivePosition !== 'inline') moveFocus()
    else if (left.shellFocused) host.parentElement?.focus()
  }

  function detachSurface(): void {
    const active = document.activeElement
    if (active instanceof HTMLElement && surface?.contains(active)) keptFocus = active
    leaving = { shellFocused: active !== null && active === surface?.parentElement?.parentElement }
  }

  // ── Focus return (§8.1) ──────────────────────────────────────────────
  /** What had focus when the container opened (#1), kept across a reopening (#13). */
  let opener: Element | null =
    initialProps.open && typeof document !== 'undefined' ? document.activeElement : null

  const isOpen = (): boolean => snapshot.state !== 'closing' && snapshot.state !== 'closed'

  function returnFocus(): void {
    if (isOpen()) return
    const active = document.activeElement
    // Leave focus alone if something else has taken it since.
    if (opener instanceof HTMLElement && opener.isConnected && (!active || active === document.body)) {
      opener.focus()
    }
  }

  let pendingReady: { openingId: number; run: () => void } | null = null

  function runWhenReady(): void {
    if (!pendingReady || !form || formOpening !== pendingReady.openingId) return
    const { run } = pendingReady
    pendingReady = null
    afterRender(run)
  }

  // ── Restart (§8, #14) ────────────────────────────────────────────────
  /** The `formKey` of the current opening or restart. */
  let keyAtStart = initialProps.formKey
  /** Where focus was when a restart began, until focus has been dealt with. */
  let restartFocus: {
    openingId: number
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
      openingId: snapshot.openingId,
      element,
      inside: Boolean(container?.contains(element)),
      parked: element === container && snapshot.state === 'submitting',
    }
  }

  /** Called after a commit: `autoFocus` in re-created content must not pull focus in from outside. */
  function keepOutsideFocus(renderedOpeningId: number): void {
    if (!restartFocus || restartFocus.inside || renderedOpeningId === restartFocus.openingId) return
    const { element } = restartFocus
    const active = document.activeElement
    if (active === element || !containerElement()?.contains(active)) return
    if (element instanceof HTMLElement && element !== document.body && element.isConnected) element.focus()
    else if (active instanceof HTMLElement) active.blur()
  }

  function syncFormKey(): void {
    // A change that comes with an opening has been taken in by it, so it is not a restart.
    if (!Object.is(props.formKey, keyAtStart)) machine.restart()
  }

  function moveFocus(kind: EntryKind = 'opening'): void {
    const restarted = restartFocus
    restartFocus = null
    const container = containerElement()
    if (!container) return
    const active = document.activeElement
    if (kind === 'restart') {
      // Only focus that the restart took away is moved, and never from outside the container.
      if (!restarted?.inside || (!restarted.parked && restarted.element?.isConnected)) return
      if (active !== document.body && !container.contains(active)) return
    }
    // React's `autoFocus` has already focused its element while committing.
    if (active !== container && container.contains(active)) return
    if (kind === 'opening' && view.effectivePosition === 'inline') {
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
    checkConsumerMarkup({
      ...regions,
      form,
      titleId: view.titleId,
      hasHeaderSlot: props.header !== undefined,
    })
  }

  // ── Lifecycle (§8) ───────────────────────────────────────────────────
  const machine = createFormContainerMachine(
    {
      emitOpenChange: (reason) => props.onOpenChange(false, { reason }),
      emitDirtyChange: (isDirty) => props.onDirtyChange?.(isDirty),
      emitCloseComplete: () => props.onCloseComplete?.(),
      callOnSubmit: (data, details) => holdWhileHidden(props.onSubmit(data, details)),
      closeStartHandler: () => {
        const ask = props.onCloseStart
        return ask && ((reason) => holdWhileHidden(ask(reason)))
      },
      dirtyInactivityHandler: () => props.onDirtyInactivity,
      captureValues: () => (form ? collectFormValues(form) : null),
      afterRender,
      whenContentReady: (run) => {
        keyAtStart = props.formKey
        pendingReady = {
          openingId: snapshot.openingId,
          // A task later: some content fills in over a few renders after it appears, such as the
          // native `<select>` of a Radix Select, and belongs in the baseline.
          run: () => {
            setTimeout(() => {
              run()
              runDevChecks()
            }, 0)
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
      genericError: () => resolveLabels(props.labels).genericError,
    },
    snapshot,
  )
  // Before the first render, so that it (and server rendering) already sees an open container.
  machine.mount(initialProps.open)

  // ── The exit transition (#12) ────────────────────────────────────────
  /** Whether a positioned surface is rendered, and will therefore report the end of its exit. */
  let surfaceMounted = false

  function setSurfaceMounted(mounted: boolean): void {
    surfaceMounted = mounted
    if (!mounted) afterRender(() => machine.exitComplete())
  }

  function setOpen(open: boolean): void {
    // Read before the content of this opening is rendered.
    if (open && snapshot.state === 'closed') {
      opener = document.activeElement
      keptFocus = null
      leaving = null
    }
    machine.setOpen(open)
    if (open) return
    // Inline has no exit transition, and a surface that never rendered has none to finish.
    afterRender(() => {
      if (!surfaceMounted) machine.exitComplete()
    })
  }

  // ── Editing during submission (§8) ───────────────────────────────────
  let focusToRestore: HTMLElement | null = null

  function handleSubmit(event: Event): void {
    if (event.target !== event.currentTarget) return
    // Cancel the native submission in every state (§8, Native Submission).
    event.preventDefault()
    const active = document.activeElement
    const { submitter } = event as SubmitEvent
    if (snapshot.state === 'idle') lastSubmitter = submitter
    if (!machine.submit(submitter) || snapshot.state !== 'submitting') return
    // The content is not inert until the next render, so focus can still be moved out of it first.
    if (active instanceof HTMLElement && regions.content?.contains(active)) {
      focusToRestore = active
      containerElement()?.focus()
    }
  }

  /** Called after a commit; restores focus once the content is no longer inert. */
  function restoreFocus(): void {
    if (!focusToRestore || snapshot.state === 'submitting') return
    const target = focusToRestore
    focusToRestore = null
    if (snapshot.state !== 'idle' || !target.isConnected) return
    const active = document.activeElement
    // Leave focus alone if the user moved it while waiting.
    if (active === containerElement() || active === document.body) target.focus()
  }

  // ── Retrying (§7) ────────────────────────────────────────────────────
  /** The submitter of the latest submission. */
  let lastSubmitter: HTMLElement | null = null

  function retry(): void {
    const result = snapshot.submitResult
    if (snapshot.state !== 'idle' || result?.status !== 'error' || result.retryable !== true || !form) return
    // A retry control among the messages goes away with the result, so focus leaves it first.
    const notifications = form.querySelector(':scope > [data-fc-region="notifications"]')
    if (notifications?.contains(document.activeElement)) containerElement()?.focus()
    const submitter = lastSubmitter as HTMLButtonElement | null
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

  // ── Values ───────────────────────────────────────────────────────────
  const handled = new WeakSet<Event>()

  function handleValueChange(event: Event): void {
    // A render during the event, before React's `onChange`, would overwrite the edit in a
    // controlled field. `isDirty` is current at once; React hears of it after the event.
    store.defer(() => machine.updateDirty())
    // React puts a controlled field back after the event if the consumer did not accept the edit.
    if (handled.has(event)) return
    handled.add(event)
    setTimeout(() => machine.recheckDirty(), 0)
  }

  function handleReset(): void {
    const opening = snapshot.openingId
    // The event fires before values are restored, so read them in a later task.
    setTimeout(() => {
      if (snapshot.openingId === opening) machine.updateDirty()
    }, 0)
  }

  // ── State exposed to the consumer (§7) ───────────────────────────────
  const resetDirtyBaseline = (): void => machine.resetDirtyBaseline()
  const requestClose: FormContainerSlotProps['requestClose'] = (reason) => machine.requestClose(reason)
  const restart = (): void => machine.restart()

  const handle: FormContainerHandle = {
    get isDirty() {
      return snapshot.isDirty
    },
    get isSubmitting() {
      return snapshot.isSubmitting
    },
    get submitResult() {
      return snapshot.submitResult
    },
    get state() {
      return snapshot.state
    },
    get effectivePosition() {
      return view.effectivePosition
    },
    get formId() {
      return view.formId
    },
    get titleId() {
      return view.titleId
    },
    resetDirtyBaseline,
    requestClose,
    retry,
    restart,
  }

  const wiring: Omit<FormContainerWiring, 'registerDescription'> = {
    getForm: () => form,
    setForm(element, openingId) {
      form = element
      formOpening = openingId
      runWhenReady()
    },
    unsetForm(element) {
      if (form === element) form = null
    },
    setRegion(name, element) {
      regions[name] = element
    },
    handleSubmit,
    handleValueChange,
    handleReset,
  }

  return {
    store,
    machine,
    handle,
    wiring,
    drain,
    surface: {
      element: surface,
      attach: attachSurface,
      detach: detachSurface,
      markInside: (event: Event) => void insideEvents.add(event),
      isInside: (event: Event) => insideEvents.has(event),
    },
    returnFocus,
    setOpen,
    setSurfaceMounted,
    restoreFocus,
    syncFormKey,
    keepOutsideFocus,
    resetDirtyBaseline,
    requestClose,
    retry,
    restart,
    /** The component's effects are running: on mount, and again whenever it is shown. */
    attach(): void {
      shown = true
      // `mount(false)` only re-arms the machine after a trial unmount or after being hidden.
      machine.mount(false)
      for (const resume of waiting.splice(0)) resume()
    },
    detach(): void {
      shown = false
      machine.unmount()
    },
    commit(nextProps: ResolvedProps, nextView: View): void {
      props = nextProps
      view = nextView
    },
  }
}

const neverChanges = (): (() => void) => () => {}
const onClient = (): boolean => true
const onServer = (): boolean => false

/** Ids unique within the document (§8.1). A suffix is only needed when two React roots collide. */
function useUniqueId(): string {
  const base = useId()
  const [claimed, setClaimed] = useState(base)
  // Claimed in an effect: a claim made while rendering would leak under StrictMode.
  useLayoutEffect(() => {
    const claim = claimId(base)
    setClaimed(claim.id)
    return claim.release
  }, [base])
  return claimed
}

export function useFormContainer(props: ResolvedProps) {
  const id = useUniqueId()
  const formId = `${id}-form`
  const titleId = `${id}-title`
  const descriptionId = `${id}-description`

  const labels = useMemo(() => resolveLabels(props.labels), [props.labels])
  const title = props.title?.trim() ? props.title : labels.title

  // ── Position (§3, §5) ────────────────────────────────────────────────
  const [lastPosition, setLastPosition] = useState<Position>(() =>
    isPosition(props.position) ? props.position : 'center')
  if (isPosition(props.position) && props.position !== lastPosition) setLastPosition(props.position)
  const position = isPosition(props.position) ? props.position : lastPosition
  const isMobile = useMobileViewport(props.mobileBreakpoint)
  const { effective: effectivePosition, issue } = resolveEffectivePosition(position, props.mobilePosition, isMobile)
  const positioned = effectivePosition !== 'inline'

  // ── Controller ───────────────────────────────────────────────────────
  const view: View = { effectivePosition, formId, titleId }
  const [tick, setTick] = useState(0)
  const [controller] = useState(() => createController(props, view, setTick))
  const { snapshot } = controller.store
  useSyncExternalStore(controller.store.subscribe, controller.store.getVersion, controller.store.getVersion)
  useInsertionEffect(() => controller.commit(props, view))
  useImperativeHandle(props.ref, () => controller.handle, [controller])

  // The order of these effects matters: re-arm, then apply `open`, then run what is waiting.
  useLayoutEffect(() => {
    controller.attach()
    return controller.detach
  }, [controller])
  useLayoutEffect(() => controller.setOpen(props.open), [controller, props.open])
  // After `open`, so that a key that changes with an opening is not also a restart.
  useLayoutEffect(() => controller.syncFormKey(), [controller, props.formKey])
  // Disabling dirty inactivity stops a running timer (§8, Dirty Inactivity).
  const inactivityEnabled = isTimerDuration(props.dirtyInactivityMs) && Boolean(props.onDirtyInactivity)
  useLayoutEffect(() => controller.machine.syncDirtyInactivity(), [controller, inactivityEnabled])
  useLayoutEffect(() => controller.restoreFocus())
  useLayoutEffect(() => controller.keepOutsideFocus(snapshot.openingId))
  // A passive effect, so that the effects of the content (such as the focus trap) are in place first.
  useEffect(() => controller.drain(tick))

  // ── Warnings ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (!isPosition(props.position)) devWarn(`Invalid position "${String(props.position)}"; it is ignored.`)
  }, [props.position])
  const mobilePosition = props.mobilePosition
  useEffect(() => {
    if (issue === 'mixed') {
      devWarn('position and mobilePosition mix inline with a positioned value; the default mapping is used.')
    } else if (issue === 'invalid-mobile') {
      devWarn(`Invalid mobilePosition "${String(mobilePosition)}"; the default mapping is used.`)
    }
  }, [issue, mobilePosition])
  const hasContent = props.children !== undefined
  useEffect(() => {
    if (!hasContent) devWarn('FormContainer needs a content slot (children).')
  }, [hasContent])

  // ── Context ──────────────────────────────────────────────────────────
  const [descriptions, setDescriptions] = useState(0)
  const [wiring] = useState<FormContainerWiring>(() => ({
    ...controller.wiring,
    registerDescription() {
      setDescriptions((count) => count + 1)
      return () => setDescriptions((count) => count - 1)
    },
  }))

  const { isDirty, isSubmitting, submitResult, state, openingId } = snapshot
  const { resetDirtyBaseline, requestClose, retry, restart } = controller
  const slotProps = useMemo<FormContainerSlotProps>(
    () => ({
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
    }),
    [
      formId, titleId, descriptionId, isDirty, isSubmitting, submitResult,
      resetDirtyBaseline, requestClose, retry, restart,
    ],
  )

  const internals: FormContainerInternals = {
    labels,
    title,
    description: props.description,
    titleLevel: props.titleLevel,
    positioned,
    footerPlacement: props.footerPlacement,
    locked: state === 'submitting',
    openingId,
    hasDescription: descriptions > 0,
    wiring,
  }

  // ── The surface ──────────────────────────────────────────────────────
  // False on the server and while hydrating, true from the first render of a client mount.
  const hydrated = useSyncExternalStore(neverChanges, onClient, onServer)
  const isOpen = state === 'idle' || state === 'submitting' || state === 'confirmingClose'
  // A positioned container keeps its content through the exit transition.
  const rendered = isOpen || (positioned && state === 'closing')
  const [attached, setAttached] = useState(false)
  if (attached && !rendered) setAttached(false)
  const [attach] = useState(() => (host: HTMLElement) => {
    controller.surface.attach(host)
    // Only once the surface is in the document, so that React's `autoFocus` takes effect.
    setAttached(true)
  })

  return {
    slotProps,
    internals,
    effectivePosition,
    isOpen,
    surface: {
      ...controller.surface,
      element: hydrated ? controller.surface.element : null,
      attach,
      rendered: rendered && attached,
    },
    returnFocus: controller.returnFocus,
    closeRequest: controller.machine.closeRequest,
    setSurfaceMounted: controller.setSurfaceMounted,
  }
}
