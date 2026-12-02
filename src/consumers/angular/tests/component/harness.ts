import { createComponent, provideZonelessChangeDetection, type Type } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import axe from 'axe-core'
import { afterEach, expect, vi } from 'vitest'
import type { CloseRequest } from '@/components/base/form-container'
import type { Api } from '@/lib/fakeApi'

const mounted: Array<() => void> = []

afterEach(() => {
  for (const unmount of mounted.splice(0)) unmount()
})

export const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

interface Emitter<T> {
  subscribe(listener: (value: T) => void): unknown
}

/**
 * Mounts a screen as its parent would: its `openChange` is applied to its `open` input.
 * `props` sets inputs, for example `props.open = true`. `onCloseRequest` sees the reason of each close request.
 */
export async function mountScreen<T extends object>(
  component: Type<T>,
  initial: Record<string, unknown>,
  { onCloseRequest }: { onCloseRequest?: (request: CloseRequest) => void } = {},
) {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const host = document.body.appendChild(document.createElement('div'))
  const ref = createComponent(component, { environmentInjector: app.injector, hostElement: host })
  const screen = ref.instance as T & { openChange?: Emitter<boolean>; closeRequest?: Emitter<CloseRequest> }

  for (const [name, value] of Object.entries(initial)) ref.setInput(name, value)
  screen.openChange?.subscribe((open) => ref.setInput('open', open))
  if (onCloseRequest) screen.closeRequest?.subscribe(onCloseRequest)
  app.attachView(ref.hostView)
  await app.whenStable()

  const props = new Proxy({} as Record<string, unknown>, {
    set(_, name: string, value: unknown) {
      ref.setInput(name, value)
      return true
    },
  })

  let alive = true
  const unmount = (): void => {
    if (!alive) return
    alive = false
    app.destroy()
  }
  mounted.push(unmount)
  return { props, host, screen, unmount }
}

export function stubApi(overrides: Partial<Api> = {}): Api {
  return {
    saveSettings: vi.fn(async () => {}),
    saveProfile: vi.fn(async () => {}),
    createAccount: vi.fn(async () => {}),
    loadRecord: vi.fn(async () => ({ city: 'London', notes: 'Head office' })),
    saveRecord: vi.fn(async () => {}),
    ...overrides,
  }
}

/** Waits until a positioned container has opened: focus is inside and its baseline is captured. */
export async function openedDialog(): Promise<HTMLElement> {
  await vi.waitFor(() => {
    const container = document.querySelector('dialog[open]')
    expect(container?.contains(document.activeElement)).toBe(true)
  })
  await sleep(50)
  return document.querySelector<HTMLElement>('dialog[open]')!
}

/** Ids of the axe rules the element breaks. Landmark coverage is a page concern, not a container's. */
export async function axeViolations(element: Element): Promise<string[]> {
  const results = await axe.run(element, { rules: { region: { enabled: false } } })
  return results.violations.map((violation) => violation.id)
}
