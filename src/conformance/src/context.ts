/** Per-test mounting, spies and locators shared by every suite. */
import type {
  Adapter,
  Browser,
  CloseReason,
  Level,
  Mounted,
  Position,
  SpecProps,
  RegionName,
  Runner,
  SlotData,
  SlotName,
  SlotRenderer,
  Slots,
  SubmitResult,
} from './adapter.js'
import { accessibleName, DIALOG_SELECTOR, isShown, settle, sleep, stableRect } from './dom.js'
import { defaultContent } from './fixtures.js'
import { el, markFixtures } from './nodes.js'
import { requirements } from './requirements.js'

export interface HarnessOptions {
  position?: Position
  props?: Partial<SpecProps>
  slots?: Partial<Slots>
  /** Whether the consumer applies `onOpenChange(false)`. Default true. */
  applyOpenChange?: boolean
}

export interface TestControls {
  skip(note: string): void
}

type TestFn = (test: TestControls) => unknown

const VIEWPORT = { width: 1280, height: 800 }
const WAIT = { timeout: 3000, interval: 10 }

export type Harness = Awaited<ReturnType<Context['mount']>>
export type Context = ReturnType<typeof createContext>

export function createContext(options: { adapter: Adapter; runner: Runner; browser: Browser; levels: Level[] }) {
  const { adapter, runner, browser, levels } = options
  const { expect, vi, it } = runner
  const { page, userEvent } = browser

  let harnesses: Array<{ unmount(): Promise<void>; openCalls(): unknown[] }> = []
  let cleanups: Array<() => void> = []
  let nativeSubmits: Array<{ defaultPrevented: boolean }> = []
  let watching = false
  let opener: HTMLButtonElement
  let openerClicks = 0
  let probes = 0

  const cleanup = (fn: () => void): void => void cleanups.push(fn)

  /** Records whether each native submission was cancelled, and stops it navigating the page. */
  function watchSubmits(): void {
    if (watching) return
    watching = true
    const listener = (event: Event): void => {
      nativeSubmits.push({ defaultPrevented: event.defaultPrevented })
      event.preventDefault()
    }
    window.addEventListener('submit', listener)
    cleanup(() => window.removeEventListener('submit', listener))
  }

  /** Errors that reach the window: uncaught exceptions and unhandled rejections. */
  function watchErrors(): unknown[] {
    const errors: unknown[] = []
    const onError = (event: ErrorEvent): void => void errors.push(event.error ?? event.message)
    const onRejection = (event: PromiseRejectionEvent): void => void errors.push(event.reason)
    window.addEventListener('error', onError)
    window.addEventListener('unhandledrejection', onRejection)
    cleanup(() => {
      window.removeEventListener('error', onError)
      window.removeEventListener('unhandledrejection', onRejection)
    })
    return errors
  }

  async function setup(): Promise<void> {
    await page.viewport(VIEWPORT.width, VIEWPORT.height)
    harnesses = []
    cleanups = []
    nativeSubmits = []
    watching = false
    openerClicks = 0
    document.body.innerHTML = ''
    opener = document.createElement('button')
    opener.id = 'fcs-opener'
    opener.type = 'button'
    opener.textContent = 'Opener'
    opener.setAttribute('data-fcs-fixture', '')
    opener.style.cssText = 'position:fixed;left:8px;top:8px;width:80px;height:32px'
    opener.addEventListener('click', () => openerClicks++)
    document.body.append(opener)
  }

  async function teardown(): Promise<void> {
    const openCalls = harnesses.flatMap((h) => h.openCalls())
    for (const harness of harnesses) await harness.unmount()
    // Let focus management and other deferred cleanup finish.
    await sleep(20)
    for (const fn of cleanups.splice(0)) fn()
    document.body.innerHTML = ''
    document.body.removeAttribute('style')
    await page.viewport(VIEWPORT.width, VIEWPORT.height)
    // §8, Control Model.
    expect(openCalls, 'onOpenChange must never be called with true').not.toContain(true)
  }

  async function mount(opts: HarnessOptions = {}) {
    const probe = `fcs-${++probes}`
    const position = opts.position ?? opts.props?.position ?? 'center'
    const host = document.createElement('div')
    host.setAttribute('data-fcs-host', probe)
    document.body.append(host)

    const slotData: Partial<Record<SlotName, SlotData>> = {}
    const renders: Record<SlotName, number> = { content: 0, header: 0, footer: 0, notifications: 0 }
    const record = (name: SlotName, render: SlotRenderer): SlotRenderer => (data) => {
      slotData[name] = data
      renders[name]++
      const nodes = markFixtures(render(data))
      return name === 'content'
        ? [...markFixtures(el('span', { 'data-fcs-probe': probe, hidden: true })), ...nodes]
        : nodes
    }
    const supplied: Slots = { content: defaultContent, ...opts.slots }
    const slots = Object.fromEntries(
      (Object.entries(supplied) as [SlotName, SlotRenderer | undefined][])
        .filter((entry): entry is [SlotName, SlotRenderer] => Boolean(entry[1]))
        .map(([name, render]) => [name, record(name, render)]),
    ) as unknown as Slots

    let mounted: Mounted | undefined
    const dirtyLog: Array<{ value: boolean; at: number }> = []
    const given = opts.props ?? {}

    const openChange = vi.fn((open: boolean, details?: { reason: CloseReason }) => {
      given.onOpenChange?.(open, details)
      if (open === false && opts.applyOpenChange !== false) void mounted?.update({ open: false })
    })
    const submit = vi.fn(given.onSubmit ?? ((): void => {}))
    const dirtyChange = vi.fn((isDirty: boolean) => {
      dirtyLog.push({ value: isDirty, at: performance.now() })
      given.onDirtyChange?.(isDirty)
    })
    const closeComplete = vi.fn(() => given.onCloseComplete?.())
    const closeStart = given.onCloseStart ? vi.fn(given.onCloseStart) : undefined
    const inactivityLog: Array<{ args: unknown[]; at: number }> = []
    const { onDirtyInactivity } = given
    const inactivity = onDirtyInactivity
      ? vi.fn((...args: unknown[]) => {
          inactivityLog.push({ args, at: performance.now() })
          onDirtyInactivity()
        })
      : undefined

    const props: SpecProps = {
      open: true,
      ...given,
      position,
      onOpenChange: openChange,
      onSubmit: submit,
      onDirtyChange: dirtyChange,
      onCloseComplete: closeComplete,
      ...(closeStart ? { onCloseStart: closeStart } : {}),
      ...(inactivity ? { onDirtyInactivity: inactivity } : {}),
    }

    let alive = true
    const unmount = async (): Promise<void> => {
      if (!alive) return
      alive = false
      await mounted?.unmount()
    }
    harnesses.push({ unmount, openCalls: () => openChange.mock.calls.map((call) => call[0]) })

    if (props.open) opener.focus()
    mounted = await adapter.mount({ host, props, slots })
    watchSubmits()
    const api = mounted

    // ── Locators: only DOM the specification defines ──────────────────────
    const maybeForm = (): HTMLFormElement | null =>
      document.querySelector(`[data-fcs-probe="${probe}"]`)?.closest('form') ?? null

    function form(): HTMLFormElement {
      const found = maybeForm()
      if (!found) throw new Error('No <form> holds the content slot')
      return found
    }

    const dialog = (): HTMLElement | null => form().closest<HTMLElement>(DIALOG_SELECTOR)
    /** The dialog (positioned) or the form (inline). */
    const container = (): HTMLElement => dialog() ?? form()
    /** Everything the container renders: the dialog, or for inline the host. */
    const scope = (): HTMLElement => dialog() ?? host

    function title(): HTMLElement | null {
      const id = Object.values(slotData).find((data) => data?.titleId)?.titleId
        ?? container().getAttribute('aria-labelledby')
      return id ? document.getElementById(id) : null
    }

    const status = (): HTMLElement | null => form().querySelector<HTMLElement>('[role="status"]')

    /** Buttons the implementation rendered, found by accessible name. */
    const buttons = (label: string): HTMLButtonElement[] =>
      [...scope().querySelectorAll<HTMLButtonElement>('button, input[type="submit"], input[type="button"]')]
        .filter((button) => !button.closest('[data-fcs-fixture]') && accessibleName(button) === label)

    function button(label: string): HTMLButtonElement {
      const found = buttons(label)
      if (found.length !== 1) throw new Error(`Expected one button named "${label}", found ${found.length}`)
      return found[0]!
    }

    function fixture<T extends Element = HTMLElement>(id: string): T {
      const found = document.querySelector<T>(`[data-fcs-id="${id}"]`)
      if (!found) throw new Error(`Fixture "${id}" is not rendered`)
      return found
    }

    function control<T extends Element = HTMLInputElement>(name: string): T {
      const found = form().querySelector<T>(`[name="${name}"]`)
      if (!found) throw new Error(`No control named "${name}" in the form`)
      return found
    }

    function slot(name: SlotName = 'content'): SlotData {
      const data = slotData[name]
      if (!data) throw new Error(`The ${name} slot has not been rendered`)
      return data
    }

    return {
      position,
      host,
      opener,
      openerClicks: () => openerClicks,
      mounted: api,
      openChange,
      submit,
      dirtyChange,
      dirtyLog,
      closeComplete,
      closeStart,
      inactivity,
      inactivityLog,
      renders,
      nativeSubmits,
      unmount,

      update: (changes: Partial<SpecProps>) => api.update(changes),
      state: () => api.state(),
      actions: api.actions,
      flush: () => api.flush(),
      reasons: () => openChange.mock.calls.map((call) => call[1]?.reason),

      maybeForm,
      form,
      dialog,
      container,
      scope,
      title,
      status,
      buttons,
      button,
      submitButton: () => button(adapter.capabilities.defaultLabels.submit),
      cancelButton: () => button(adapter.capabilities.defaultLabels.cancel),
      region: (name: RegionName) => adapter.capabilities.locateRegion?.(scope(), name) ?? null,
      fixture,
      control,
      slot,
      shown: () => isShown(maybeForm()),

      /** Sets a value the way a user edit does: with an `input` event. */
      type(name: string, value: string): void {
        const input = control(name)
        input.value = value
        input.dispatchEvent(new Event('input', { bubbles: true }))
      },

      /** Waits until the form is visible, with focus inside if the container is a dialog. */
      async opened(waitFor: { focus?: boolean } = {}): Promise<void> {
        await vi.waitFor(() => {
          expect(isShown(maybeForm()), 'the form is visible').toBe(true)
          const surface = dialog()
          if (surface && waitFor.focus !== false) {
            expect(surface.contains(document.activeElement), 'focus is inside the dialog').toBe(true)
          }
        }, WAIT)
        await settle()
        const surface = dialog()
        if (surface) await stableRect(surface)
      },

      /** Waits for the exit to complete, as reported by `onCloseComplete`. */
      async closed(times = 1): Promise<void> {
        await vi.waitFor(() => {
          expect(closeComplete.mock.calls.length, 'onCloseComplete calls').toBeGreaterThanOrEqual(times)
        }, WAIT)
        await settle()
      },

      /** Waits for as long as an exit transition would take, then requires a visible form. */
      async expectStillOpen(): Promise<void> {
        await settle()
        await sleep(300)
        expect(isShown(maybeForm()), 'the container is still open').toBe(true)
      },

      /** Waits until a submission with this result has been applied. */
      async settledWith(status: SubmitResult['status']): Promise<void> {
        await vi.waitFor(() => {
          expect(api.state().isSubmitting).toBe(false)
          expect(api.state().submitResult?.status).toBe(status)
        }, WAIT)
        await api.flush()
        await settle()
      },

      /** A real pointer click at a point the container does not cover. */
      async clickOutside(): Promise<void> {
        const covered = dialog()?.getBoundingClientRect()
        if (covered) {
          const right = window.innerWidth - 88
          const bottom = window.innerHeight - 40
          const middleX = right / 2
          const middleY = bottom / 2
          const spot = [
            [8, 8], [right, 8], [8, bottom], [right, bottom],
            [8, middleY], [right, middleY], [middleX, 8], [middleX, bottom],
          ].find(([x, y]) =>
            x! + 80 <= covered.left || x! >= covered.right || y! + 32 <= covered.top || y! >= covered.bottom)
          if (!spot) throw new Error('The container covers every point tried outside it')
          opener.style.left = `${spot[0]}px`
          opener.style.top = `${spot[1]}px`
        }
        // Forced: the browser's hit testing decides whether the backdrop or the opener gets it.
        await userEvent.click(opener, { force: true })
      },
    }
  }

  /** Mounts and waits for the opening to finish. */
  async function open(opts: HarnessOptions = {}) {
    const harness = await mount(opts)
    await harness.opened()
    return harness
  }

  /** Registers a test for a catalogued requirement. */
  function req(id: string, level: Level, detailOrFn: string | TestFn, maybeFn?: TestFn): void {
    const entry = requirements.find((r) => r.id === id)
    if (!entry) throw new Error(`Unknown requirement ${id}`)
    if (entry.level !== level) throw new Error(`${id} is ${entry.level} in the catalog, not ${level}`)

    const detail = typeof detailOrFn === 'string' ? ` (${detailOrFn})` : ''
    const fn = typeof detailOrFn === 'string' ? maybeFn! : detailOrFn
    const name = `[${level}] ${id} — ${entry.summary}${detail}`

    if (!levels.includes(level)) it.skip(name, () => {})
    else it(name, async (test) => void (await fn({ skip: (note) => test.skip(note) })))
  }

  return { adapter, expect, vi, page, userEvent, req, mount, open, setup, teardown, cleanup, watchErrors, wait: WAIT }
}
