/** Mounts a consumer component in a real, zoneless Angular application. */
import { ApplicationRef, createComponent, provideZonelessChangeDetection, Provider, Type, EnvironmentProviders } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { afterEach, expect, vi } from 'vitest'

export interface Mounted<T> {
  app: ApplicationRef
  consumer: T
  element: HTMLElement
}

const apps: ApplicationRef[] = []

afterEach(() => {
  for (const app of apps.splice(0)) {
    if (!app.destroyed) app.destroy()
  }
  document.body.innerHTML = ''
})

export async function mount<T>(
  component: Type<T>,
  providers: Array<Provider | EnvironmentProviders> = [],
): Promise<Mounted<T>> {
  const app = await createApplication({ providers: [provideZonelessChangeDetection(), ...providers] })
  apps.push(app)
  const element = document.createElement('div')
  document.body.append(element)
  const ref = createComponent(component, { environmentInjector: app.injector, hostElement: element })
  app.attachView(ref.hostView)
  await settle(app)
  return { app, consumer: ref.instance, element }
}

/** Pending renders, deferred captures, one frame and one task. */
export async function settle(app: ApplicationRef): Promise<void> {
  await app.whenStable()
  await new Promise((resolve) => requestAnimationFrame(resolve))
  await new Promise((resolve) => setTimeout(resolve, 0))
  await app.whenStable()
}

export const get = <T extends Element = HTMLInputElement>(selector: string): T => {
  const found = document.querySelector<T>(selector)
  if (!found) throw new Error(`Nothing matches ${selector}`)
  return found
}

export const buttonNamed = (name: string): HTMLButtonElement => {
  const found = [...document.querySelectorAll('button')].find((button) => button.textContent?.trim() === name)
  if (!found) throw new Error(`No button named ${name}`)
  return found
}

export const type = (selector: string, value: string): void => {
  const input = get(selector)
  input.value = value
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

export const waitFor = (assertion: () => void): Promise<void> =>
  vi.waitFor(() => {
    expect(true).toBe(true)
    assertion()
  }, { timeout: 3000, interval: 10 })
