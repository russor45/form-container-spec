/** Escape presses that are not close requests (§8, Escape Key). */
import { describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import { h } from 'vue'
import { control, mount, opened, query, sleep } from './harness.js'

const dispatch = (init: KeyboardEventInit = {}): void =>
  void control('name').dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true, composed: true, ...init }),
  )

describe('Escape handled before the container', () => {
  it.each([
    ['a repeat', { repeat: true }],
    ['a composition', { isComposing: true }],
  ])('ignores %s, and takes the next plain press', async (_, init) => {
    const t = mount({ applyOpenChange: false })
    await opened(t)
    dispatch(init)
    await sleep(20)
    expect(t.events.openChange).not.toHaveBeenCalled()
    dispatch()
    expect(t.events.openChange.mock.calls).toEqual([[false, { reason: 'escape' }]])
  })

  it.each([
    ['preventDefault', (event: { preventDefault(): void; stopPropagation(): void }) => event.preventDefault()],
    ['stopPropagation', (event: { preventDefault(): void; stopPropagation(): void }) => event.stopPropagation()],
  ])('ignores a press the content handled with %s', async (_, handle) => {
    const t = mount({
      slots: { content: () => h('input', { name: 'name', 'aria-label': 'Name', onKeydown: handle }) },
    })
    await opened(t)
    control('name').focus()
    await userEvent.keyboard('{Escape}')
    await sleep(20)
    expect(t.events.openChange).not.toHaveBeenCalled()
  })

  it('ignores a press from an open popover, and takes one from outside it', async () => {
    const t = mount({
      applyOpenChange: false,
      slots: {
        content: () => [
          h('input', { name: 'name', 'aria-label': 'Name' }),
          h('div', { id: 'popup', popover: 'manual' }, [h('input', { name: 'inner', 'aria-label': 'Inner' })]),
        ],
      },
    })
    await opened(t)
    query('#popup').showPopover()
    control('inner').focus()
    await userEvent.keyboard('{Escape}')
    await sleep(20)
    expect(t.events.openChange).not.toHaveBeenCalled()
    control('name').focus()
    await userEvent.keyboard('{Escape}')
    expect(t.events.openChange.mock.calls).toEqual([[false, { reason: 'escape' }]])
  })

  it('takes a press after focus was lost to the page', async () => {
    const t = mount({ applyOpenChange: false })
    await opened(t)
    ;(document.activeElement as HTMLElement).blur()
    document.body.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true, composed: true }),
    )
    expect(t.events.openChange.mock.calls).toEqual([[false, { reason: 'escape' }]])
  })
})
