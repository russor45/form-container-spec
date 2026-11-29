import { describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { h, ref } from 'vue'
import { consoleMessages } from './console.js'
import { closed, deferred, dialog, field, form, mount, opened, query, region, sleep } from './harness.js'

describe('§9 lazy rendering', () => {
  it.each(['center', 'inline'] as const)('renders %s content only once the container first opens', async (position) => {
    const content = vi.fn(() => field('Name', 'name'))
    const t = mount({ props: { position, open: false, lazy: true }, slots: { content } })
    await sleep(30)
    expect(content).not.toHaveBeenCalled()
    t.props.open = true
    await opened(t)
    expect(content).toHaveBeenCalled()
    t.props.open = false
    await closed(t)
    expect(document.querySelector('form')).toBeNull()
  })
})

describe('§8.1 scrolling content region', () => {
  it('leaves the tab sequence again after content changed during a submission', async () => {
    const note = ref('before')
    const gate = deferred<unknown>()
    const t = mount({
      props: { closeOnSuccess: false },
      slots: { content: () => [h('div', { style: 'height: 3000px' }, note.value), field('Name', 'name')] },
    })
    await opened(t)
    t.events.submit.mockReturnValue(gate.promise)
    form().requestSubmit()
    await vi.waitFor(() => expect(region('content').inert).toBe(true))
    note.value = 'saving'
    await sleep(60)
    gate.resolve(undefined)
    await vi.waitFor(() => expect(region('content').inert).toBe(false))
    await vi.waitFor(() => expect(region('content').getAttribute('tabindex')).toBeNull())
  })
})

describe('outside interaction and dev checks', () => {
  it('keeps typed text in a field that sets its initial value with defaultValue', async () => {
    const t = mount({ slots: { content: () => field('Title', 'title', { defaultValue: 'Old' }) } })
    await opened(t)
    await userEvent.fill(query('[name="title"]'), 'New')
    await sleep(30)
    expect(query<HTMLInputElement>('[name="title"]').value).toBe('New')
  })

  it('ignores a context-menu click outside', async () => {
    const t = mount()
    await opened(t)
    await userEvent.click(query('[data-fc-overlay]'), { button: 'right', position: { x: 5, y: 5 } })
    await sleep(100)
    expect(t.events.openChange).not.toHaveBeenCalled()
    expect(dialog().isConnected).toBe(true)
  })

  it('does not warn about named elements that submit no value', async () => {
    const t = mount({
      slots: { footer: () => [h('output', { name: 'total' }, '3'), h('fieldset', { name: 'group' })] },
    })
    await opened(t)
    await sleep(30)
    expect(consoleMessages).toEqual([])
  })
})
