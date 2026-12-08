import { describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { nextTick } from 'vue'
import type { Position } from '../../registry/new-york-v4/ui/form-container/index.js'
import { button, closed, deferred, mount, opened, region, type } from './harness.js'

const ALL: Position[] = ['center', 'left', 'right', 'top', 'bottom', 'inline']

describe('§10 the state machine applies identically to all positions', () => {
  it.each(ALL)('%s runs open → dirty → guarded cancel → submit → success close → reopen', async (position) => {
    const gate = deferred<unknown>()
    const onCloseStart = vi.fn(() => false)
    const t = mount({ props: { position, onCloseStart, debounceMs: 10 } })
    await opened(t)

    type('name', 'Grace')
    expect(t.api.isDirty).toBe(true)
    await vi.waitFor(() => expect(t.events.dirtyChange).toHaveBeenLastCalledWith(true))

    await userEvent.click(button('Cancel'))
    expect(onCloseStart).toHaveBeenCalledWith('cancel')
    expect(t.api.state).toBe('idle')

    t.events.submit.mockReturnValue(gate.promise)
    await userEvent.click(button('Save'))
    expect(t.api.state).toBe('submitting')
    await nextTick()
    expect(region('content').inert).toBe(true)

    gate.resolve(undefined)
    await closed(t)
    expect(t.events.openChange.mock.calls).toEqual([[false, { reason: 'success' }]])
    expect(t.events.dirtyChange).toHaveBeenLastCalledWith(false)
    expect(t.events.closeComplete).toHaveBeenCalledOnce()

    t.props.open = true
    await opened(t)
    expect(t.api).toMatchObject({ isDirty: false, isSubmitting: false, submitResult: null })
  })
})
