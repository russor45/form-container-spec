import { html } from 'lit'
import { afterEach, describe, expect, it, vi } from 'vitest'
import '@form-container-spec/lit'
import type { FcsFormContainer } from '@form-container-spec/lit'
import { DeniedError, FakeServer, ValidationError } from '../src/lib/fake-server.ts'
import { mountFcs } from '../src/lib/demo.ts'
import type { DerivedState, Observer } from '../src/lib/observe.ts'

afterEach(() => {
  vi.useRealTimers()
  document.body.replaceChildren()
})

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

describe('FakeServer', () => {
  it('succeeds and counts created records, with one change event', async () => {
    const server = new FakeServer()
    server.latencyMs = 5
    let changes = 0
    server.addEventListener('change', () => changes++)
    expect(server.created).toBe(0)
    await expect(server.save({ name: 'Ada' })).resolves.toEqual({ id: 1 })
    expect(server.created).toBe(1)
    expect(changes).toBe(1)
  })

  it('rejects the email with a ValidationError', async () => {
    const server = new FakeServer()
    server.latencyMs = 1
    server.outcome = 'reject-email'
    const error = await server.save({}).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ValidationError)
    expect((error as ValidationError).fields.email).toBe('That email is already registered.')
    expect(server.created).toBe(0)
  })

  it('denies with a DeniedError', async () => {
    const server = new FakeServer()
    server.latencyMs = 1
    server.outcome = 'deny'
    await expect(server.save({})).rejects.toBeInstanceOf(DeniedError)
  })

  it.each(['crash', 'throw-raw'] as const)('%s rejects with TypeError("Failed to fetch")', async (outcome) => {
    const server = new FakeServer()
    server.latencyMs = 1
    server.outcome = outcome
    const error = await server.save({}).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(TypeError)
    expect((error as Error).message).toBe('Failed to fetch')
  })

  it('hang resolves only after 3000 ms', async () => {
    vi.useFakeTimers()
    const server = new FakeServer()
    server.outcome = 'hang'
    let settled = false
    void server.save({}).then(() => (settled = true))
    await vi.advanceTimersByTimeAsync(2999)
    expect(settled).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    expect(settled).toBe(true)
    expect(server.created).toBe(1)
  })

  it('loads a seeded record', async () => {
    const server = new FakeServer()
    server.latencyMs = 1
    await expect(server.load('ada')).resolves.toEqual({ id: 'ada', name: 'Ada Lovelace', email: 'ada@example.com' })
  })
})

function demo(setup: Partial<FcsFormContainer>): { el: FcsFormContainer; observer: Observer; states: DerivedState[] } {
  const el = document.createElement('fcs-form-container')
  document.body.append(el)
  const observer = mountFcs(el, {
    position: 'center',
    slots: { content: () => html`<label>Name <input name="name" value="Ada" /></label>` },
    ...setup,
  })
  const states: DerivedState[] = [observer.snapshot().state]
  observer.addEventListener('update', () => {
    const state = observer.snapshot().state
    if (states.at(-1) !== state) states.push(state)
  })
  return { el, observer, states }
}

describe('observe', () => {
  it('logs submit then result, and derives idle → submitting → closing → closed', async () => {
    const { el, observer, states } = demo({ onSubmit: () => wait(50).then(() => undefined) })
    el.open = true
    await el.updateComplete
    await wait(20)
    el.querySelector('form')!.requestSubmit()
    await wait(800)
    expect(observer.log.map((e) => e.kind).filter((k) => k === 'submit' || k === 'result')).toEqual(['submit', 'result'])
    expect(observer.log.find((e) => e.kind === 'submit')!.detail).toContain('"name":"Ada"')
    expect(observer.log.find((e) => e.kind === 'result')!.detail).toBe('success')
    // In order; a momentary 'idle' between submitting and closing is legitimate (#8 runs after render).
    const order = ['closed', 'idle', 'submitting', 'closing', 'closed']
    let at = 0
    for (const state of states) if (state === order[at]) at++
    expect(at, `states were ${states.join(' → ')}`).toBe(order.length)
    expect(observer.log.some((e) => e.kind === 'open-change' && e.detail.includes('success'))).toBe(true)
    expect(observer.log.some((e) => e.kind === 'close-complete')).toBe(true)
  })

  it('logs the opening as an open-change entry', async () => {
    const { el, observer } = demo({ onSubmit: () => undefined })
    el.open = true
    await el.updateComplete
    await wait(10)
    expect(observer.log[0]?.kind).toBe('open-change')
    expect(observer.log[0]?.detail).toBe('opened')
  })

  it('derives confirmingClose while onCloseStart is pending', async () => {
    const { el, observer } = demo({ onSubmit: () => undefined, onCloseStart: () => new Promise<boolean>(() => {}) })
    el.open = true
    await el.updateComplete
    await wait(20)
    el.requestClose('cancel')
    expect(observer.snapshot().state).toBe('confirmingClose')
    expect(observer.log.at(-1)).toMatchObject({ kind: 'close-start', detail: 'cancel' })
  })

  it('a close that bypasses a pending onCloseStart does not leave the next opening in confirmingClose', async () => {
    const { el, observer } = demo({ onSubmit: () => undefined, onCloseStart: () => new Promise<boolean>(() => {}) })
    el.open = true
    await el.updateComplete
    await wait(20)
    el.requestClose('cancel')
    expect(observer.snapshot().state).toBe('confirmingClose')
    const closed = new Promise((resolve) => el.addEventListener('fcs-close-complete', resolve, { once: true }))
    el.open = false // "Discard changes" while the confirmation is still showing
    await closed
    el.open = true
    await el.updateComplete
    await wait(20)
    expect(observer.snapshot().state).toBe('idle')
  })

  it('dispose restores the original callbacks', () => {
    const onSubmit = () => undefined
    const { el, observer } = demo({ onSubmit })
    expect(el.onSubmit).not.toBe(onSubmit)
    observer.dispose()
    expect(el.onSubmit).toBe(onSubmit)
  })

  it('rewrap wraps a callback assigned after observe', async () => {
    const { el, observer } = demo({ onSubmit: () => undefined })
    el.onCloseStart = () => true
    observer.rewrap()
    el.open = true
    await el.updateComplete
    await wait(20)
    el.requestClose('cancel')
    await wait(10)
    expect(observer.log.some((e) => e.kind === 'close-start')).toBe(true)
  })
})
