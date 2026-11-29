import { describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { h, nextTick } from 'vue'
import { button, closed, control, deferred, dialog, field, form, mount, opened, region, sleep, type, type Harness } from './harness.js'

const open = async (t: Harness): Promise<void> => {
  t.opener.focus()
  t.props.open = true
  await opened(t)
}

describe('§8.1 initial focus', () => {
  it('focuses the first tabbable element in the content region, not the close button', async () => {
    const t = mount({ props: { open: false } })
    await open(t)
    expect(document.activeElement).toBe(control('name'))
  })

  it('prefers the element marked autofocus', async () => {
    const t = mount({
      props: { open: false },
      slots: { content: () => [field('First', 'first'), field('Second', 'second', { autofocus: true })] },
    })
    await open(t)
    expect(document.activeElement).toBe(control('second'))
  })

  it('skips disabled and hidden controls', async () => {
    const t = mount({
      props: { open: false },
      slots: {
        content: () => [
          h('input', { name: 'a', disabled: true }),
          h('input', { name: 'b', type: 'hidden' }),
          h('input', { name: 'c', style: 'display:none' }),
          field('Real', 'd'),
        ],
      },
    })
    await open(t)
    expect(document.activeElement).toBe(control('d'))
  })

  it('falls back to the container element', async () => {
    const t = mount({ props: { open: false }, slots: { content: () => h('p', 'Are you sure?') } })
    await open(t)
    expect(document.activeElement).toBe(dialog())
    expect(dialog().getAttribute('tabindex')).toBe('-1')
  })

  it('moves focus inside when mounted open', async () => {
    const t = mount()
    await opened(t)
    expect(document.activeElement).toBe(control('name'))
  })

  it('traps focus within a positioned container', async () => {
    const t = mount({ props: { position: 'left' } })
    await opened(t)
    for (let i = 0; i < 8; i++) {
      await userEvent.tab()
      expect(dialog().contains(document.activeElement)).toBe(true)
    }
    t.opener.focus()
    await nextTick()
    expect(dialog().contains(document.activeElement)).toBe(true)
  })

  it('makes the page behind a positioned container inert to interaction and assistive technology', async () => {
    const t = mount()
    await opened(t)
    expect(t.opener.closest('[aria-hidden="true"]')).not.toBeNull()
    expect(getComputedStyle(t.opener).pointerEvents).toBe('none')
  })

  it('returns focus to the opener on close', async () => {
    const t = mount({ props: { open: false } })
    await open(t)
    t.props.open = false
    await closed(t)
    await vi.waitFor(() => expect(document.activeElement).toBe(t.opener))
  })

  it('does not move focus for an inline container', async () => {
    const t = mount({ props: { position: 'inline', open: false } })
    await open(t)
    await sleep(30)
    expect(document.activeElement).toBe(t.opener)
  })

  it('honours autofocus in an inline container', async () => {
    const t = mount({
      props: { position: 'inline', open: false },
      slots: { content: () => field('Name', 'name', { autofocus: true }) },
    })
    await open(t)
    await vi.waitFor(() => expect(document.activeElement).toBe(control('name')))
  })

  it('does not trap focus in an inline container', async () => {
    const t = mount({ props: { position: 'inline' } })
    await opened(t)
    t.opener.focus()
    expect(document.activeElement).toBe(t.opener)
  })
})

describe('§8 editing during submission', () => {
  const submitting = async (position: 'center' | 'inline' = 'center') => {
    const gate = deferred<unknown>()
    const t = mount({ props: { position } })
    await opened(t)
    type('name', 'Grace')
    t.events.submit.mockReturnValue(gate.promise)
    control('name').focus()
    await userEvent.keyboard('{Enter}')
    await vi.waitFor(() => expect(region('content').inert).toBe(true))
    return { t, gate }
  }

  it.each(['center', 'inline'] as const)('makes the %s content inert without changing data or isDirty', async (position) => {
    const { t, gate } = await submitting(position)
    expect(form().getAttribute('aria-busy')).toBe('true')
    expect(control('name').disabled).toBe(false)
    expect(new FormData(form()).get('name')).toBe('Grace')
    expect(t.api.isDirty).toBe(true)
    await userEvent.keyboard('x')
    expect(control('name').value).toBe('Grace')
    gate.resolve({ status: 'blocked', reason: 'no' })
    await vi.waitFor(() => expect(region('content').inert).toBe(false))
    expect(form().hasAttribute('aria-busy')).toBe(false)
  })

  it('keeps focus in the container and restores it on return to idle', async () => {
    const { gate } = await submitting()
    expect(document.activeElement).toBe(dialog())
    gate.resolve({ status: 'blocked', reason: 'no' })
    await vi.waitFor(() => expect(document.activeElement).toBe(control('name')))
  })

  it('does not steal focus back if the user moved it elsewhere', async () => {
    const { gate } = await submitting('inline')
    button('Cancel').focus()
    gate.resolve({ status: 'blocked', reason: 'no' })
    await vi.waitFor(() => expect(region('content').inert).toBe(false))
    await sleep(30)
    expect(document.activeElement).toBe(button('Cancel'))
  })

  it('leaves focus on the submit button, which stays focusable', async () => {
    const t = mount()
    await opened(t)
    t.events.submit.mockReturnValue(new Promise(() => {}))
    await userEvent.click(button('Save'))
    await nextTick()
    expect(button('Save').disabled).toBe(false)
    expect(button('Save').getAttribute('aria-disabled')).toBe('true')
    expect(document.activeElement).toBe(button('Save'))
  })
})
