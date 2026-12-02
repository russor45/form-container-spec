import axe from 'axe-core'
import { afterEach, expect, vi } from 'vitest'
import { createApp, h, reactive, type Component } from 'vue'
import type { Api } from '@/lib/fakeApi'

const mounted: Array<() => void> = []

afterEach(() => {
  for (const unmount of mounted.splice(0)) unmount()
})

export const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

/** Mounts a screen as its parent would: `update:open` is applied to `props.open`. */
export function mountScreen<P extends Record<string, unknown>>(component: Component, initial: P) {
  const props = reactive({ ...initial }) as P
  /** Every `update:open` the screen emitted. */
  const updateOpen = vi.fn<(open: boolean) => void>()
  const host = document.body.appendChild(document.createElement('div'))
  const app = createApp({
    render: () =>
      h(component, {
        ...props,
        'onUpdate:open': (open: boolean) => {
          updateOpen(open)
          ;(props as Record<string, unknown>).open = open
        },
      }),
  })
  app.mount(host)

  let alive = true
  const unmount = (): void => {
    if (!alive) return
    alive = false
    app.unmount()
  }
  mounted.push(unmount)
  return { props, host, unmount, updateOpen }
}

export function stubApi(overrides: Partial<Api> = {}): Api {
  return {
    saveSettings: vi.fn(async () => {}),
    saveProfile: vi.fn(async () => {}),
    createAccount: vi.fn(async () => {}),
    loadRecord: vi.fn(async () => ({ city: 'London', notes: 'Head office' })),
    saveRecord: vi.fn(async () => {}),
    createProject: vi.fn(async () => {}),
    ...overrides,
  }
}

/** Waits until a positioned container has opened: focus is inside and its baseline is captured. */
export async function openedDialog(): Promise<HTMLElement> {
  await vi.waitFor(() => {
    const container = document.querySelector('[role="dialog"]')
    expect(container?.contains(document.activeElement)).toBe(true)
  })
  // Outside-pointer listeners are registered in a timeout, and enter transitions must finish.
  await sleep(300)
  return document.querySelector<HTMLElement>('[role="dialog"]')!
}

/** Ids of the axe rules the element breaks. Landmark coverage is a page concern, not a container's. */
export async function axeViolations(element: Element): Promise<string[]> {
  const results = await axe.run(element, { rules: { region: { enabled: false } } })
  return results.violations.map((violation) => violation.id)
}
