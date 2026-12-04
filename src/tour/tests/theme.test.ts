import { html } from 'lit'
import { afterEach, describe, expect, it } from 'vitest'
import { commands } from 'vitest/browser'
import '@form-container-spec/lit'
import type { FcsFormContainer, Position } from '@form-container-spec/lit'
import '../src/styles/tokens.css'
import '../src/styles/tour.css'
import '../src/styles/fcs-theme.css'

afterEach(async () => {
  document.body.replaceChildren()
  await commands.setReducedMotion(false)
})

async function openAt(position: Position): Promise<FcsFormContainer> {
  const el = document.createElement('fcs-form-container')
  el.position = position
  el.formTitle = `Theme ${position}`
  el.slots = { content: () => html`<label>Name <input name="name" /></label>` }
  el.onSubmit = () => undefined
  el.onOpenChange = (open) => {
    el.open = open
  }
  document.body.append(el)
  el.open = true
  await el.updateComplete
  return el
}

const resolved = (property: string) => {
  const probe = document.createElement('div')
  probe.style.backgroundColor = `var(${property})`
  document.body.append(probe)
  const value = getComputedStyle(probe).backgroundColor
  probe.remove()
  return value
}

const closeComplete = (el: Element, withinMs: number) =>
  new Promise<number>((resolve, reject) => {
    const start = performance.now()
    const timer = setTimeout(() => reject(new Error(`no fcs-close-complete within ${withinMs} ms`)), withinMs)
    el.addEventListener(
      'fcs-close-complete',
      () => {
        clearTimeout(timer)
        resolve(performance.now() - start)
      },
      { once: true },
    )
  })

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

describe('fcs-form-container theme', () => {
  it.each(['center', 'left', 'right', 'top', 'bottom', 'inline'] as const)(
    'each position renders with the theme surface: %s',
    async (position) => {
      const el = await openAt(position)
      const container = el.querySelector<HTMLElement>(
        position === 'inline' ? 'div[data-fcs-container]' : 'dialog[data-fcs-container]',
      )!
      const surface = resolved('--surface')
      expect(surface).not.toBe('rgba(0, 0, 0, 0)')
      expect(getComputedStyle(container).backgroundColor).toBe(surface)
    },
  )

  it('exit animation completes', async () => {
    const el = await openAt('right')
    const done = closeComplete(el, 1000)
    el.open = false
    await expect(done).resolves.toBeTypeOf('number')
  })

  it('reopen during exit is not stuck in closing', async () => {
    const el = await openAt('right')
    await wait(300) // let the entry finish, so that the exit has somewhere to go
    el.open = false
    await el.updateComplete
    expect(el.querySelector('dialog')!.dataset.state).toBe('closing')
    el.open = true
    await wait(400)
    const dialog = el.querySelector('dialog')!
    expect(dialog.open).toBe(true)
    expect(dialog.dataset.state).not.toBe('closing')
  })

  it('reduced motion: closing completes at once, without an entry animation', async () => {
    await commands.setReducedMotion(true)
    const el = await openAt('right')
    const dialog = el.querySelector('dialog')!
    expect(getComputedStyle(dialog).transitionDuration.split(',').every((d) => parseFloat(d) === 0)).toBe(true)
    const done = closeComplete(el, 100)
    el.open = false
    await expect(done).resolves.toBeLessThan(100)
  })
})
