/** Custom form values: getValues, valuesEqual and notifyValueChange (spec §6, §7, §8). */
import { html } from 'lit'
import { describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import type { SlotData, SubmitResult } from '../../src/index.js'
import { $, mount, type, wait } from './helpers.js'

/** Tags held in script, with no named control. */
function tagState(initial: string[] = []) {
  const state = { tags: [...initial] }
  return { state, getValues: () => state }
}

const unnamed = { content: () => html`<p>Tags</p>` }

describe('custom form values', () => {
  it('notifyValueChange makes the form dirty, and clean again on revert', async () => {
    const tags = tagState()
    const { element } = await mount({ getValues: tags.getValues, slots: unnamed })
    tags.state.tags.push('urgent')
    expect(element.isDirty, 'no event, no notification').toBe(false)
    element.notifyValueChange()
    expect(element.isDirty).toBe(true)
    tags.state.tags.pop()
    element.notifyValueChange()
    expect(element.isDirty).toBe(false)
  })

  it('gives notifyValueChange to slots', async () => {
    let data: SlotData | undefined
    const tags = tagState()
    const { element } = await mount({
      getValues: tags.getValues,
      slots: {
        content: (slot) => {
          data = slot
          return html`<p>Tags</p>`
        },
      },
    })
    tags.state.tags.push('x')
    data!.notifyValueChange()
    expect(element.isDirty).toBe(true)
  })

  it('submits the getValues result as data', async () => {
    const tags = tagState(['a'])
    const { element, submits } = await mount({ getValues: tags.getValues, slots: unnamed, closeOnSuccess: false })
    tags.state.tags.push('b')
    $<HTMLFormElement>(element, 'form').requestSubmit()
    await vi.waitFor(() => expect(submits).toHaveLength(1))
    expect(submits[0]).toEqual({ tags: ['a', 'b'] })
  })

  it('treats a throwing getValues at submission as a thrown error', async () => {
    let fail = false
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { element, submits } = await mount({
      getValues: () => {
        if (fail) throw new Error('unavailable')
        return { tags: [] }
      },
      slots: unnamed,
    })
    fail = true
    $<HTMLFormElement>(element, 'form').requestSubmit()
    await vi.waitFor(() => expect(element.submitResult?.status).toBe('error'))
    expect(submits).toEqual([])
    expect(errors).toHaveBeenCalled()
    errors.mockRestore()
  })

  it('keeps isDirty when getValues throws during a check', async () => {
    let fail = false
    const tags = tagState()
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { element } = await mount({
      getValues: () => {
        if (fail) throw new Error('unavailable')
        return tags.state
      },
      slots: unnamed,
    })
    tags.state.tags.push('x')
    element.notifyValueChange()
    fail = true
    element.notifyValueChange()
    expect(element.isDirty).toBe(true)
    expect(errors).toHaveBeenCalled()
    errors.mockRestore()
  })

  it('blocks Escape after a change made by code', async () => {
    const tags = tagState()
    const { element, calls } = await mount({
      getValues: tags.getValues,
      preventCloseWhenDirty: true,
      slots: {
        content: ({ notifyValueChange }) => html`<button
          type="button"
          @click=${() => {
            tags.state.tags.push('sample')
            notifyValueChange()
          }}
        >Add sample tag</button>`,
      },
    })
    await userEvent.click($(element, 'button'))
    expect(element.isDirty).toBe(true)
    await userEvent.keyboard('{Escape}')
    await wait(50)
    expect(calls).toEqual([])
  })

  it('recaptures the supplied values after success', async () => {
    const tags = tagState()
    const { element } = await mount(
      { getValues: tags.getValues, slots: unnamed, closeOnSuccess: false },
      async (): Promise<SubmitResult> => ({ status: 'success' }),
    )
    tags.state.tags.push('saved')
    element.notifyValueChange()
    $<HTMLFormElement>(element, 'form').requestSubmit()
    await vi.waitFor(() => expect(element.submitResult?.status).toBe('success'))
    await element.updateComplete
    expect(element.isDirty).toBe(false)
    tags.state.tags.pop()
    element.notifyValueChange()
    expect(element.isDirty).toBe(true)
  })

  it('a valuesEqual that ignores surrounding spaces keeps the form clean, in FormData mode', async () => {
    const valuesEqual = vi.fn((a: Record<string, unknown>, b: Record<string, unknown>) =>
      String(a.name).trim() === String(b.name).trim())
    const { element } = await mount({ valuesEqual })
    const input = $<HTMLInputElement>(element, 'input[name="name"]')
    type(input, ' Ada ')
    expect(element.isDirty).toBe(false)
    expect(valuesEqual).toHaveBeenLastCalledWith({ name: 'Ada' }, { name: ' Ada ' })
    type(input, 'Grace')
    expect(element.isDirty).toBe(true)
  })

  it('treats a throwing valuesEqual as not equal', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { element } = await mount({
      valuesEqual: () => {
        throw new Error('cannot compare')
      },
    })
    type($<HTMLInputElement>(element, 'input[name="name"]'), 'Ada')
    expect(element.isDirty).toBe(true)
    errors.mockRestore()
  })

  it('keeps the baseline, its source and isDirty when a recapture throws', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
    const tags = tagState()
    const { element } = await mount({ getValues: tags.getValues, slots: unnamed })
    tags.state.tags.push('x')
    element.notifyValueChange()
    element.getValues = () => {
      throw new Error('unavailable')
    }
    await element.updateComplete
    element.resetDirtyBaseline()
    await wait(50)
    expect(errors).toHaveBeenCalled()
    expect(element.isDirty).toBe(true)
    tags.state.tags.pop()
    element.notifyValueChange()
    expect(element.isDirty, 'still read from the source of the baseline').toBe(false)
    errors.mockRestore()
  })
})
