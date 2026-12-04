/**
 * Watches an <fcs-form-container> for the inspector: wraps its `on*` callbacks to log each call,
 * and derives the lifecycle state from public state, the rendered `data-state` and the callbacks.
 */
import type { FcsFormContainer, SubmitResult } from '@form-container-spec/lit'

export type DerivedState = 'closed' | 'idle' | 'submitting' | 'confirmingClose' | 'closing'

export interface LogEntry {
  at: number
  kind: 'open-change' | 'dirty-change' | 'submit' | 'result' | 'close-start' | 'close-complete' | 'dirty-inactivity'
  detail: string
}

export interface Snapshot {
  state: DerivedState
  isDirty: boolean
  isSubmitting: boolean
  submitResult: SubmitResult | null
}

const CALLBACKS = [
  'onOpenChange',
  'onSubmit',
  'onDirtyChange',
  'onDirtyInactivity',
  'onCloseStart',
  'onCloseComplete',
] as const
type CallbackName = (typeof CALLBACKS)[number]
/** Installed as logging no-ops when the demo has none, because they change no behaviour. */
const OPTIONAL: readonly CallbackName[] = ['onDirtyChange', 'onCloseComplete']

const WRAPPED = Symbol('observed')
type Fn = ((...args: any[]) => any) & { [WRAPPED]?: true }

const isThenable = (value: unknown): value is PromiseLike<unknown> =>
  typeof (value as { then?: unknown } | null)?.then === 'function'

/** JSON for the log, with files shown as `File(name)`. */
export function describeData(data: unknown): string {
  return JSON.stringify(data, (_key, value: unknown) => (value instanceof File ? `File(${value.name})` : value))
}

const MAX_LOG = 200

export class Observer extends EventTarget {
  readonly #el: FcsFormContainer
  readonly #originals = new Map<CallbackName, Fn | undefined>()
  readonly #log: LogEntry[] = []
  #confirming = 0
  /** Bumped when a close completes: a confirmation still pending then belongs to an earlier opening. */
  #confirmEpoch = 0
  #lastDataState: string | null = null
  readonly #mutations: MutationObserver
  readonly #onEvent = () => this.#reread()
  /** Setting `open` to false bypasses a pending `onCloseStart`, which may then never answer. */
  readonly #onCloseComplete = () => {
    this.#confirming = 0
    this.#confirmEpoch++
    this.#reread()
  }

  constructor(el: FcsFormContainer) {
    super()
    this.#el = el
    this.rewrap()
    for (const name of ['fcs-state-change', 'fcs-dirty-change', 'fcs-open-change', 'fcs-close-complete']) {
      el.addEventListener(name, this.#onEvent)
    }
    el.addEventListener('fcs-close-complete', this.#onCloseComplete)
    this.#mutations = new MutationObserver(() => this.#reread())
    this.#mutations.observe(el, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-state'] })
    this.#lastDataState = this.#dataState()
  }

  get log(): readonly LogEntry[] {
    return this.#log
  }

  snapshot(): Snapshot {
    const el = this.#el
    return {
      state: this.#state(),
      isDirty: el.isDirty,
      isSubmitting: el.isSubmitting,
      submitResult: el.submitResult,
    }
  }

  /** Wraps every `on*` callback that is not wrapped yet, for example one assigned before an opening. */
  rewrap(): void {
    const el = this.#el as unknown as Record<CallbackName, Fn | undefined>
    for (const name of CALLBACKS) {
      const current = el[name]
      if (current?.[WRAPPED]) continue
      if (!current && !OPTIONAL.includes(name)) continue
      this.#originals.set(name, current)
      const wrapper: Fn = this.#wrap(name, current)
      wrapper[WRAPPED] = true
      el[name] = wrapper
    }
  }

  dispose(): void {
    const el = this.#el as unknown as Record<CallbackName, Fn | undefined>
    for (const [name, original] of this.#originals) el[name] = original
    this.#originals.clear()
    for (const name of ['fcs-state-change', 'fcs-dirty-change', 'fcs-open-change', 'fcs-close-complete']) {
      this.#el.removeEventListener(name, this.#onEvent)
    }
    this.#el.removeEventListener('fcs-close-complete', this.#onCloseComplete)
    this.#mutations.disconnect()
  }

  #wrap(name: CallbackName, original: Fn | undefined): Fn {
    switch (name) {
      case 'onOpenChange':
        return (open: boolean, details?: { reason: string }) => {
          this.#add('open-change', open ? 'opened' : `closed: ${details?.reason ?? 'unknown'}`)
          return original?.(open, details)
        }
      case 'onSubmit':
        return (data: unknown, details?: { submitter: HTMLElement | null }) => {
          const submitter = (details?.submitter as HTMLButtonElement | null)?.value
          this.#add('submit', submitter ? `${describeData(data)} via ${submitter}` : describeData(data))
          let returned: unknown
          try {
            returned = original?.(data, details)
          } catch (error) {
            this.#add('result', 'throw')
            throw error
          }
          if (!isThenable(returned)) {
            this.#add('result', statusOf(returned))
            return returned
          }
          return Promise.resolve(returned).then(
            (value) => {
              this.#add('result', statusOf(value))
              return value
            },
            (error: unknown) => {
              this.#add('result', 'throw')
              throw error
            },
          )
        }
      case 'onDirtyChange':
        return (isDirty: boolean) => {
          this.#add('dirty-change', String(isDirty))
          return original?.(isDirty)
        }
      case 'onDirtyInactivity':
        return () => {
          this.#add('dirty-inactivity', 'still dirty, no changes')
          return original?.()
        }
      case 'onCloseComplete':
        return () => {
          this.#add('close-complete', '')
          return original?.()
        }
      case 'onCloseStart':
        return (reason: string) => {
          this.#confirming++
          const epoch = this.#confirmEpoch
          this.#add('close-start', reason)
          const done = () => {
            if (epoch !== this.#confirmEpoch) return
            this.#confirming = Math.max(0, this.#confirming - 1)
            this.#reread()
          }
          let answer: unknown
          try {
            answer = original?.(reason)
          } catch (error) {
            done()
            throw error
          }
          if (!isThenable(answer)) {
            done()
            return answer
          }
          return Promise.resolve(answer).finally(done)
        }
    }
  }

  #dataState(): string | null {
    return this.#el.querySelector(':scope > [data-fcs-container]')?.getAttribute('data-state') ?? null
  }

  #state(): DerivedState {
    const el = this.#el
    const rendered = this.#dataState()
    if (rendered === 'closing') return 'closing'
    if (!el.open) return 'closed'
    if (this.#confirming > 0) return 'confirmingClose'
    if (el.isSubmitting) return 'submitting'
    return 'idle'
  }

  #reread(): void {
    const rendered = this.#dataState()
    // The element reports closing through onOpenChange, but never its opening: the render shows it.
    if (rendered === 'open' && this.#lastDataState !== 'open' && this.#lastDataState !== 'closing') {
      this.#add('open-change', 'opened')
    }
    if (rendered !== null) this.#lastDataState = rendered
    this.dispatchEvent(new Event('update'))
  }

  #add(kind: LogEntry['kind'], detail: string): void {
    this.#log.push({ at: performance.now(), kind, detail })
    if (this.#log.length > MAX_LOG) this.#log.shift()
    this.dispatchEvent(new Event('update'))
  }
}

function statusOf(value: unknown): string {
  if (value === undefined || value === null) return 'success'
  const status = (value as { status?: unknown }).status
  return typeof status === 'string' ? status : 'error'
}

/** Call after the callbacks are set and before `open`. */
export function observe(el: FcsFormContainer): Observer {
  return new Observer(el)
}
