import { StrictMode, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { createRoot, type Root } from 'react-dom/client'
import { expect, vi } from 'vitest'
import { FormContainer } from '../../registry/new-york-v4/ui/form-container/index.js'
import type {
  CloseReason,
  FormContainerHandle,
  FormContainerProps,
  FormContainerSlot,
  FormValues,
  SubmitDetails,
} from '../../registry/new-york-v4/ui/form-container/index.js'

export interface TestSlots {
  content?: FormContainerProps['children']
  header?: FormContainerSlot
  footer?: FormContainerSlot
  notifications?: FormContainerSlot
}

export interface MountOptions {
  props?: Partial<FormContainerProps> & Record<`data-${string}`, string>
  slots?: TestSlots
  /** Whether `onOpenChange(false)` is applied by the consumer. Defaults to true. */
  applyOpenChange?: boolean
  strict?: boolean
}

const mounted: Array<() => void> = []

export const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

/** Resolves once pending renders and effects have run. */
export async function flush(): Promise<void> {
  await sleep(0)
  await sleep(0)
}

export async function unmountAll(): Promise<void> {
  for (const unmount of mounted.splice(0)) unmount()
  // Let focus scopes finish their deferred cleanup.
  await sleep(10)
  document.body.innerHTML = ''
  document.body.removeAttribute('style')
}

/** Creates a root that is unmounted after the test. */
export function createTestRoot(host: HTMLElement, options?: Parameters<typeof createRoot>[1]) {
  const root = createRoot(host, options)
  return { root, unmount: track(root) }
}

export function track(root: Root): () => void {
  let alive = true
  const unmount = (): void => {
    if (!alive) return
    alive = false
    flushSync(() => root.unmount())
  }
  mounted.push(unmount)
  return unmount
}

export function appendHost(): HTMLDivElement {
  const host = document.createElement('div')
  document.body.append(host)
  return host
}

/** A text field with an uncontrolled initial value. */
export function Field({ label, ...input }: { label: string } & React.ComponentProps<'input'>) {
  return (
    <label className="flex gap-2">
      {label}
      <input {...input} />
    </label>
  )
}

export const defaultContent: ReactNode = (
  <>
    <Field label="Name" name="name" defaultValue="Ada" />
    <Field label="Email" name="email" />
  </>
)

export function mount(options: MountOptions = {}) {
  const props: Record<string, unknown> = { position: 'center', open: true, ...options.props }
  const slots: TestSlots = { content: defaultContent, ...options.slots }
  const events = {
    openChange: vi.fn<(open: boolean, details: { reason: CloseReason }) => void>(),
    dirtyChange: vi.fn<(isDirty: boolean) => void>(),
    closeComplete: vi.fn<() => void>(),
    submit: vi.fn<(data: FormValues, details: SubmitDetails) => unknown>(),
  }
  let handle: FormContainerHandle | undefined
  const keepHandle = (value: FormContainerHandle | null): void => {
    if (value) handle = value
  }
  const onOpenChange = (open: false, details: { reason: CloseReason }): void => {
    events.openChange(open, details)
    if (options.applyOpenChange !== false) {
      props.open = open
      render()
    }
  }

  const outside = document.createElement('button')
  outside.id = 'opener'
  outside.textContent = 'Opener'
  document.body.append(outside)
  const host = appendHost()
  if (props.open === false) outside.focus()
  const { root, unmount } = createTestRoot(host)

  function element(): ReactNode {
    const { content, ...named } = slots
    const container = (
      <FormContainer
        ref={keepHandle}
        onSubmit={events.submit as unknown as FormContainerProps['onSubmit']}
        onDirtyChange={events.dirtyChange}
        onCloseComplete={events.closeComplete}
        {...named}
        {...(props as unknown as Pick<FormContainerProps, 'position' | 'open'>)}
        onOpenChange={onOpenChange}
      >
        {content}
      </FormContainer>
    )
    return options.strict === false ? container : <StrictMode>{container}</StrictMode>
  }

  // `onOpenChange` can arrive during a commit, where `flushSync` is not allowed.
  function render(sync = false): void {
    if (sync) flushSync(() => root.render(element()))
    else root.render(element())
  }

  render(true)

  return {
    props,
    slots,
    events,
    host,
    opener: outside,
    unmount,
    /** Re-renders the consumer with changed props or slots. */
    rerender(changes: Record<string, unknown> = {}) {
      Object.assign(props, changes)
      render(true)
      return flush()
    },
    get api(): FormContainerHandle {
      return handle!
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
  // The prototype setter, so React notices the change as it does for typing.
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value)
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
  // Radix registers its outside-pointer listener in a timeout.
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
