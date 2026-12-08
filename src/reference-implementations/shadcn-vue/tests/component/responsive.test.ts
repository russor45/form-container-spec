import { describe, expect, it, vi } from 'vitest'
import { page } from 'vitest/browser'
import { nextTick } from 'vue'
import type { Position } from '../../registry/new-york-v4/ui/form-container/index.js'
import { expectMessage } from './console.js'
import { control, deferred, dialog, form, mount, opened, sleep, type, type Harness } from './harness.js'

const resize = async (t: Harness, width: number, expected: Position): Promise<void> => {
  await page.viewport(width, 800)
  await vi.waitFor(() => expect(t.api.effectivePosition).toBe(expected))
}

describe('§5 responsive positioning', () => {
  it('treats widths below 768 as mobile and 768 as desktop', async () => {
    const t = mount({ props: { position: 'right' } })
    await opened(t)
    await resize(t, 767, 'bottom')
    await resize(t, 768, 'right')
  })

  it('honours a custom breakpoint, also when it changes', async () => {
    await page.viewport(900, 800)
    const t = mount({ props: { position: 'left', mobileBreakpoint: 1024 } })
    await opened(t)
    await vi.waitFor(() => expect(t.api.effectivePosition).toBe('bottom'))
    t.props.mobileBreakpoint = 600
    await vi.waitFor(() => expect(t.api.effectivePosition).toBe('left'))
  })

  it('uses mobilePosition when given', async () => {
    await page.viewport(500, 800)
    const t = mount({ props: { position: 'center', mobilePosition: 'top' } })
    await opened(t)
    await vi.waitFor(() => expect(t.api.effectivePosition).toBe('top'))
    await vi.waitFor(() => expect(dialog().getBoundingClientRect().top).toBeCloseTo(0, 0))
  })

  it.each([
    ['center', 'inline'],
    ['inline', 'bottom'],
  ] as const)('uses the default mapping when %s is mixed with %s, and warns', async (position, mobilePosition) => {
    await page.viewport(500, 800)
    const t = mount({ props: { position, mobilePosition } })
    await opened(t)
    expect(t.api.effectivePosition).toBe(position)
    expectMessage(/mix/)
  })

  it('ignores an invalid mobilePosition', async () => {
    await page.viewport(500, 800)
    const t = mount({ props: { position: 'left', mobilePosition: 'middle' as Position } })
    await opened(t)
    await vi.waitFor(() => expect(t.api.effectivePosition).toBe('bottom'))
    expectMessage(/Invalid mobilePosition/)
  })
})

describe('§10.1 transition across the breakpoint', () => {
  it('moves the surface without remounting, losing state, or firing callbacks', async () => {
    const onCloseStart = vi.fn(() => true)
    const t = mount({ props: { position: 'right', onCloseStart, debounceMs: 10, closeOnSuccess: false } })
    await opened(t)
    type('name', 'Grace')
    await vi.waitFor(() => expect(t.events.dirtyChange).toHaveBeenCalledOnce())
    control('email').focus()
    const before = { dialog: dialog(), form: form(), input: control('name') }

    await resize(t, 500, 'bottom')
    await sleep(250)

    expect(dialog()).toBe(before.dialog)
    expect(form()).toBe(before.form)
    expect(control('name')).toBe(before.input)
    expect(control('name').value).toBe('Grace')
    expect(document.activeElement).toBe(control('email'))
    expect(t.api.isDirty).toBe(true)
    expect(t.api.state).toBe('idle')
    expect(dialog().getBoundingClientRect().bottom).toBeCloseTo(800, 0)
    expect(t.events.openChange).not.toHaveBeenCalled()
    expect(t.events.closeComplete).not.toHaveBeenCalled()
    expect(t.events.dirtyChange).toHaveBeenCalledOnce()
    expect(onCloseStart).not.toHaveBeenCalled()

    // The baseline survived.
    type('name', 'Ada')
    expect(t.api.isDirty).toBe(false)
  })

  it('preserves isSubmitting and submitResult', async () => {
    const gate = deferred<unknown>()
    const t = mount({ props: { position: 'left' } })
    await opened(t)
    t.events.submit.mockReturnValue(gate.promise)
    form().requestSubmit()
    await resize(t, 500, 'bottom')
    expect(t.api.isSubmitting).toBe(true)
    gate.resolve({ status: 'blocked', reason: 'no' })
    await vi.waitFor(() => expect(t.api.submitResult).not.toBeNull())
    await resize(t, 1280, 'left')
    await nextTick()
    expect(t.api.submitResult).toEqual({ status: 'blocked', reason: 'no' })
  })
})
