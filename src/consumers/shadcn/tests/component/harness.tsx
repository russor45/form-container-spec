import axe from 'axe-core'
import { StrictMode, type ComponentType, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { afterEach, expect, vi } from 'vitest'
import type { CloseReason } from '@/components/base/form-container'
import type { Api } from '@/lib/fakeApi'

const mounted: Array<() => void> = []

afterEach(() => {
  for (const unmount of mounted.splice(0)) unmount()
})

export const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

type OpenChange = (open: boolean, details?: { reason: CloseReason }) => void

/** Mounts a screen as its parent would: `onOpenChange(false)` is applied to `open`. */
export function mountScreen<P extends object>(Screen: ComponentType<P>, initial: Partial<P>) {
  const props = { ...initial } as Record<string, unknown>
  const host = document.body.appendChild(document.createElement('div'))
  const root = createRoot(host)

  const onOpenChange: OpenChange = (open, details) => {
    ;(initial as { onOpenChange?: OpenChange }).onOpenChange?.(open, details)
    props.open = open
    root.render(element())
  }

  function element(): ReactNode {
    const Component = Screen as ComponentType<Record<string, unknown>>
    return (
      <StrictMode>
        <Component {...props} onOpenChange={onOpenChange} />
      </StrictMode>
    )
  }

  flushSync(() => root.render(element()))

  let alive = true
  const unmount = (): void => {
    if (!alive) return
    alive = false
    flushSync(() => root.unmount())
  }
  mounted.push(unmount)

  return {
    host,
    unmount,
    /** Changes props as the parent would. */
    set(changes: Partial<P>): void {
      Object.assign(props, changes)
      flushSync(() => root.render(element()))
    },
  }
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
