import { expect, vi } from 'vitest'
import { createApp, h, nextTick, reactive, shallowRef, type Component, type Slots, type VNodeChild } from 'vue'
import { FormContainer } from '../../registry/new-york-v4/ui/form-container/index.js'
import type {
  CloseReason,
  FormContainerExposed,
  FormContainerProps,
  FormContainerSlotProps,
  FormValues,
  SubmitDetails,
} from '../../registry/new-york-v4/ui/form-container/index.js'

export type SlotFn = (props: FormContainerSlotProps) => VNodeChild
export type TestSlots = Partial<Record<'header' | 'content' | 'footer' | 'notifications' | 'default', SlotFn>>

export type Instance = FormContainerExposed

export interface MountOptions {
  props?: Partial<FormContainerProps>
  slots?: TestSlots
  /** Whether `openChange(false)` is applied by the consumer. Defaults to true. */
  applyOpenChange?: boolean
}

const mounted: Array<() => void> = []

export async function unmountAll(): Promise<void> {
  for (const unmount of mounted.splice(0)) unmount()
  // Let focus scopes finish their deferred cleanup.
  await sleep(10)
  document.body.innerHTML = ''
  document.body.removeAttribute('style')
}

export const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

/** A text field whose initial value survives re-renders. */
export function field(label: string, name: string, attrs: Record<string, unknown> = {}) {
  return h('label', { class: 'flex gap-2' }, [label, h('input', { name, ...attrs })])
}

export const defaultContent: SlotFn = () => [
  field('Name', 'name', { defaultValue: 'Ada' }),
  field('Email', 'email'),
]

export function mount(options: MountOptions = {}) {
  const props = reactive<Record<string, unknown>>({ position: 'center', open: true, ...options.props })
  const slots = shallowRef<TestSlots>({ content: defaultContent, ...options.slots })
  const events = {
    openChange: vi.fn<(open: boolean, details: { reason: CloseReason }) => void>(),
    updateOpen: vi.fn<(open: boolean) => void>(),
    dirtyChange: vi.fn<(isDirty: boolean) => void>(),
    closeComplete: vi.fn<() => void>(),
    submit: vi.fn<(data: FormValues, details: SubmitDetails) => unknown>(),
  }
  const instance = shallowRef<Instance>()

  const app = createApp({
    render: () =>
      h(
        // Generic components do not infer through `h`; the props are checked by the tests that set them.
        FormContainer as Component,
        {
          ref: instance,
          ...(props as unknown as FormContainerProps),
          onSubmit: (props.onSubmit as FormContainerProps['onSubmit'] | undefined)
            ?? (events.submit as unknown as FormContainerProps['onSubmit']),
          onOpenChange: (open: boolean, details: { reason: CloseReason }) => {
            events.openChange(open, details)
            if (options.applyOpenChange !== false) props.open = open
          },
          'onUpdate:open': events.updateOpen,
          onDirtyChange: events.dirtyChange,
          onCloseComplete: events.closeComplete,
        },
        slots.value as unknown as Slots,
      ),
  })

  const outside = document.createElement('button')
  outside.id = 'opener'
  outside.textContent = 'Opener'
  const host = document.createElement('div')
  document.body.append(outside, host)
  if (props.open === false) outside.focus()
  app.mount(host)

  let alive = true
  const unmount = (): void => {
    if (!alive) return
    alive = false
    app.unmount()
  }
  mounted.push(unmount)

  return {
    props,
    slots,
    events,
    host,
    opener: outside,
    unmount,
    get api(): Instance {
      return instance.value!
    },
  }
}

export type Harness = ReturnType<typeof mount>

export function query<T extends Element = HTMLElement>(selector: string): T {
  const element = document.querySelector<T>(selector)
  if (!element) throw new Error(`No element matches ${selector}`)
  return element
}

export const form = (): HTMLFormElement => query<HTMLFormElement>('form')
export const dialog = (): HTMLElement => query('[role="dialog"]')
export const control = <T extends Element = HTMLInputElement>(name: string): T => query<T>(`[name="${name}"]`)
export const region = (name: 'header' | 'content' | 'notifications' | 'footer'): HTMLElement =>
  query(`[data-fc-region="${name}"]`)

export function button(label: string): HTMLButtonElement {
  const found = Array.from(document.querySelectorAll('button')).find(
    (candidate) => (candidate.getAttribute('aria-label') ?? candidate.textContent?.trim()) === label,
  )
  if (!found) throw new Error(`No button labelled ${label}`)
  return found
}

/** Sets a value the way a user edit does: with an `input` event. */
export function type(name: string, value: string): void {
  const input = control(name)
  input.value = value
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

/** Waits until the container is idle with its baseline captured and, if positioned, focus inside. */
export async function opened(harness: Harness): Promise<void> {
  await vi.waitFor(() => {
    expect(harness.api.state).toBe('idle')
    form()
    const container = document.querySelector('[role="dialog"]')
    if (container) expect(container.contains(document.activeElement)).toBe(true)
  })
  await nextTick()
  // reka registers its outside-pointer listener in a timeout.
  await sleep(20)
}

export async function closed(harness: Harness): Promise<void> {
  await vi.waitFor(() => expect(harness.api.state).toBe('closed'))
  await sleep(10)
}

export function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (error: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}
