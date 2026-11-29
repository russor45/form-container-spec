import { describe, expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { h, nextTick } from 'vue'
import { button, closed, control, deferred, dialog, form, mount, opened, query, sleep, type, type Harness } from './harness.js'

const overlay = (): HTMLElement => query('[data-fc-overlay]')
const clickOutside = (): Promise<void> => userEvent.click(overlay(), { position: { x: 5, y: 5 } })
const escape = (): Promise<void> => userEvent.keyboard('{Escape}')

const ACTIONS = [
  ['cancel', () => userEvent.click(button('Cancel'))],
  ['close-button', () => userEvent.click(button('Close'))],
  ['escape', escape],
  ['outside', clickOutside],
] as const

const reasons = (t: Harness): string[] => t.events.openChange.mock.calls.map(([, details]) => details.reason)

describe('§8 close requests', () => {
  it.each(ACTIONS)('reports reason %s and leaves visibility to the consumer', async (reason, act) => {
    const t = mount({ applyOpenChange: false })
    await opened(t)
    await act()
    await sleep(250)
    expect(t.events.openChange.mock.calls).toEqual([[false, { reason }]])
    expect(t.events.updateOpen.mock.calls).toEqual([[false]])
    expect(t.api.state).toBe('idle')
    expect(dialog().isConnected).toBe(true)
  })

  it.each(['escape', 'outside'] as const)('closes on %s once the consumer applies it', async (reason) => {
    const t = mount()
    await opened(t)
    await (reason === 'escape' ? escape() : clickOutside())
    await vi.waitFor(() => expect(t.events.closeComplete).toHaveBeenCalledOnce())
    expect(document.querySelector('[role="dialog"]')).toBeNull()
  })

  it('sends cancel from the default cancel button of an inline container', async () => {
    const t = mount({ props: { position: 'inline' } })
    await opened(t)
    await userEvent.click(button('Cancel'))
    expect(reasons(t)).toEqual(['cancel'])
  })

  it('does not request closure on outside interaction when turned off', async () => {
    const t = mount({ props: { closeOnInteractOutside: false } })
    await opened(t)
    await clickOutside()
    await sleep(100)
    expect(t.events.openChange).not.toHaveBeenCalled()
    expect(dialog().isConnected).toBe(true)
  })

  it('provides requestClose to slots, subject to the same guards', async () => {
    const t = mount({
      props: { preventCloseWhenDirty: true },
      slots: {
        footer: ({ requestClose }) => h('button', { type: 'button', onClick: () => requestClose('cancel') }, 'Never mind'),
      },
    })
    await opened(t)
    type('name', 'x')
    await userEvent.click(button('Never mind'))
    expect(t.events.openChange).not.toHaveBeenCalled()
    type('name', 'Ada')
    await userEvent.click(button('Never mind'))
    expect(reasons(t)).toEqual(['cancel'])
  })

  it.each(ACTIONS)('preventCloseWhenDirty rejects %s and keeps the dialog visibly open', async (_, act) => {
    const t = mount({ props: { preventCloseWhenDirty: true } })
    await opened(t)
    type('name', 'Grace')
    await act()
    await sleep(250)
    expect(t.events.openChange).not.toHaveBeenCalled()
    expect(dialog().isConnected).toBe(true)
    expect(dialog().getAttribute('data-state')).toBe('open')
  })

  it('lets the consumer discard a guarded form by setting open to false', async () => {
    const t = mount({ props: { preventCloseWhenDirty: true } })
    await opened(t)
    type('name', 'Grace')
    t.props.open = false
    await vi.waitFor(() => expect(t.events.closeComplete).toHaveBeenCalled())
    expect(t.events.openChange).not.toHaveBeenCalled()
  })

  it.each([
    ['returns false', () => false],
    ['resolves false', () => Promise.resolve(false)],
    ['throws', () => {
      throw new Error('x')
    }],
  ])('stays open when onCloseStart %s', async (_, onCloseStart) => {
    const t = mount({ props: { onCloseStart } })
    await opened(t)
    await escape()
    await sleep(100)
    expect(t.events.openChange).not.toHaveBeenCalled()
    expect(dialog().getAttribute('data-state')).toBe('open')
    expect(t.api.state).toBe('idle')
  })

  it('rejects further requests while confirming, then honours the answer', async () => {
    const answer = deferred<boolean>()
    const onCloseStart = vi.fn(() => answer.promise)
    const t = mount({ props: { onCloseStart } })
    await opened(t)
    await escape()
    await escape()
    await clickOutside()
    expect(onCloseStart.mock.calls).toEqual([['escape']])
    expect(t.api.state).toBe('confirmingClose')
    expect(dialog().isConnected).toBe(true)
    answer.resolve(true)
    await vi.waitFor(() => expect(reasons(t)).toEqual(['escape']))
  })

  it('ignores an answer that arrives after the consumer closed the container', async () => {
    const answer = deferred<boolean>()
    const t = mount({ props: { onCloseStart: () => answer.promise } })
    await opened(t)
    await escape()
    t.props.open = false
    await closed(t)
    answer.resolve(true)
    await sleep(20)
    expect(t.events.openChange).not.toHaveBeenCalled()
  })

  it('rejects requests while submitting', async () => {
    const t = mount()
    await opened(t)
    t.events.submit.mockReturnValue(new Promise(() => {}))
    form().requestSubmit()
    await nextTick()
    for (const [, act] of ACTIONS) await act()
    await sleep(100)
    expect(t.events.openChange).not.toHaveBeenCalled()
    expect(dialog().getAttribute('data-state')).toBe('open')
  })

  it.each([false, true])('cancels the default action of Escape (guarded: %s)', async (guarded) => {
    const t = mount({ props: { preventCloseWhenDirty: guarded }, applyOpenChange: false })
    await opened(t)
    type('name', 'Grace')
    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    control('name').dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
  })

  it('does not close on Escape during IME composition', async () => {
    const t = mount()
    await opened(t)
    control('name').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', isComposing: true, bubbles: true, cancelable: true }))
    await sleep(30)
    expect(t.events.openChange).not.toHaveBeenCalled()
  })
})

describe('§8 closing', () => {
  it.each(['center', 'left', 'right', 'top', 'bottom'] as const)(
    'calls closeComplete only after the %s exit transition', async (position) => {
      const t = mount({ props: { position } })
      await opened(t)
      t.props.open = false
      await sleep(30)
      expect(t.api.state).toBe('closing')
      expect(dialog().getAttribute('data-state')).toBe('closed')
      expect(t.events.closeComplete).not.toHaveBeenCalled()
      await vi.waitFor(() => expect(t.events.closeComplete).toHaveBeenCalledOnce())
      expect(t.api.state).toBe('closed')
      expect(document.querySelector('form')).toBeNull()
    })

  it('completes without an exit animation', async () => {
    const t = mount({ props: { class: '!animate-none' } })
    await opened(t)
    t.props.open = false
    await vi.waitFor(() => expect(t.events.closeComplete).toHaveBeenCalledOnce())
  })

  it('removes an inline container immediately and completes', async () => {
    const t = mount({ props: { position: 'inline' } })
    await opened(t)
    t.props.open = false
    await nextTick()
    expect(document.querySelector('form')).toBeNull()
    await vi.waitFor(() => expect(t.events.closeComplete).toHaveBeenCalledOnce())
    expect(t.api.state).toBe('closed')
  })

  it('completes when closed before the content was ever rendered', async () => {
    const t = mount()
    t.props.open = false
    await vi.waitFor(() => expect(t.events.closeComplete).toHaveBeenCalledOnce())
    expect(t.api.state).toBe('closed')
  })

  it('fires no callback because of mounting open', async () => {
    const t = mount()
    await opened(t)
    await sleep(350)
    expect(t.events.openChange).not.toHaveBeenCalled()
    expect(t.events.dirtyChange).not.toHaveBeenCalled()
    expect(t.events.closeComplete).not.toHaveBeenCalled()
  })

  it('opens from closed and reports closed state before that', async () => {
    const t = mount({ props: { open: false } })
    await nextTick()
    expect(t.api.state).toBe('closed')
    expect(document.querySelector('form')).toBeNull()
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    expect(t.opener.closest('[aria-hidden="true"]')).toBeNull()
    t.props.open = true
    await opened(t)
  })

  it('#13 reopening mid-close discards values, keeps focus inside and skips closeComplete', async () => {
    const t = mount()
    await opened(t)
    type('name', 'Grace')
    t.props.open = false
    await sleep(30)
    expect(t.api.state).toBe('closing')
    t.props.open = true
    await opened(t)
    await sleep(300)
    expect(control('name').value).toBe('Ada')
    expect(t.api.isDirty).toBe(false)
    expect(document.activeElement).toBe(control('name'))
    expect(t.events.closeComplete).not.toHaveBeenCalled()
    expect(document.querySelectorAll('form')).toHaveLength(1)
    type('name', 'Hopper')
    expect(t.api.isDirty).toBe(true)
  })

  it('a late settlement only clears isSubmitting', async () => {
    const gate = deferred<unknown>()
    const t = mount()
    await opened(t)
    t.events.submit.mockReturnValue(gate.promise)
    form().requestSubmit()
    t.props.open = false
    await closed(t)
    expect(t.api.isSubmitting).toBe(true)
    gate.resolve({ status: 'success' })
    await vi.waitFor(() => expect(t.api.isSubmitting).toBe(false))
    expect(t.api.submitResult).toBeNull()
    expect(t.events.openChange).not.toHaveBeenCalled()
  })

  it('reopening discards the previous submission', async () => {
    const gate = deferred<unknown>()
    const t = mount()
    await opened(t)
    t.events.submit.mockReturnValue(gate.promise)
    form().requestSubmit()
    t.props.open = false
    await closed(t)
    t.props.open = true
    await opened(t)
    expect(t.api.isSubmitting).toBe(false)
    gate.resolve({ status: 'blocked', reason: 'old' })
    await sleep(30)
    expect(t.api.submitResult).toBeNull()
  })

  it.each(['resolve', 'reject'] as const)('a %s after unmount is harmless', async (how) => {
    const gate = deferred<unknown>()
    const t = mount()
    await opened(t)
    t.events.submit.mockReturnValue(gate.promise)
    form().requestSubmit()
    t.unmount()
    gate[how](undefined)
    await sleep(30)
    expect(t.events.openChange).not.toHaveBeenCalled()
    expect(t.events.closeComplete).not.toHaveBeenCalled()
  })

  it('reopens an inline container cleanly', async () => {
    await page.viewport(1280, 800)
    const t = mount({ props: { position: 'inline' } })
    await opened(t)
    type('name', 'Grace')
    t.props.open = false
    await closed(t)
    t.props.open = true
    await opened(t)
    expect(control('name').value).toBe('Ada')
  })
})
