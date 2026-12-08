import { describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { h, nextTick, reactive } from 'vue'
import type { FormContainerSlotProps, SubmitResult } from '../../registry/new-york-v4/ui/form-container/index.js'
import { button, deferred, field, form, mount, opened, sleep, type } from './harness.js'

/** Tags held in component state, with no named control (spec §6, Custom Form Values). */
function tagState(initial: string[] = []) {
  const state = reactive({ tags: [...initial] })
  const content = () => h('p', {}, `Tags: ${state.tags.join(', ')}`)
  return { state, content, getValues: () => state }
}

describe('§6 custom form values', () => {
  it('detects a change in reactive values without notifyValueChange', async () => {
    const tags = tagState()
    const t = mount({ props: { getValues: tags.getValues }, slots: { content: tags.content } })
    await opened(t)
    tags.state.tags.push('urgent')
    expect(t.api.isDirty).toBe(true)
    tags.state.tags.pop()
    expect(t.api.isDirty).toBe(false)
  })

  it('takes a change reported through notifyValueChange', async () => {
    const plain = { tags: [] as string[] }
    let slot: FormContainerSlotProps | undefined
    const t = mount({
      props: { getValues: () => plain },
      slots: {
        content: (props) => {
          slot = props
          return h('p', {}, 'Tags')
        },
      },
    })
    await opened(t)
    plain.tags.push('urgent')
    expect(t.api.isDirty, 'a plain object is not watched').toBe(false)
    t.api.notifyValueChange()
    expect(t.api.isDirty).toBe(true)
    plain.tags.pop()
    slot!.notifyValueChange()
    expect(t.api.isDirty).toBe(false)
  })

  it('submits the getValues result as data', async () => {
    const tags = tagState(['a'])
    const t = mount({ props: { getValues: tags.getValues, closeOnSuccess: false }, slots: { content: tags.content } })
    await opened(t)
    tags.state.tags.push('b')
    form().requestSubmit()
    await vi.waitFor(() => expect(t.events.submit).toHaveBeenCalledOnce())
    expect(t.events.submit.mock.calls[0]![0]).toEqual({ tags: ['a', 'b'] })
  })

  it('blocks Escape after a change made by code', async () => {
    const tags = tagState()
    const t = mount({
      props: { getValues: tags.getValues, preventCloseWhenDirty: true },
      slots: {
        content: () => [
          tags.content(),
          h('button', { type: 'button', onClick: () => tags.state.tags.push('sample') }, 'Add sample tag'),
        ],
      },
    })
    await opened(t)
    await userEvent.click(button('Add sample tag'))
    expect(t.api.isDirty).toBe(true)
    await userEvent.keyboard('{Escape}')
    await sleep(50)
    expect(t.events.openChange).not.toHaveBeenCalled()
    expect(t.api.state).toBe('idle')
  })

  it('recaptures the supplied values after success', async () => {
    const tags = tagState()
    const t = mount({
      props: { getValues: tags.getValues, closeOnSuccess: false, onSubmit: async (): Promise<SubmitResult> => ({ status: 'success' }) },
      slots: { content: tags.content },
    })
    await opened(t)
    tags.state.tags.push('saved')
    form().requestSubmit()
    await vi.waitFor(() => expect(t.api.submitResult?.status).toBe('success'))
    await nextTick()
    expect(t.api.isDirty).toBe(false)
    tags.state.tags.pop()
    expect(t.api.isDirty).toBe(true)
  })

  it('ignores the reset a restart makes, and captures the new record', async () => {
    const tags = tagState(['a'])
    const t = mount({ props: { getValues: tags.getValues, formKey: 1 }, slots: { content: tags.content } })
    await opened(t)
    tags.state.tags.push('edited')
    expect(t.api.isDirty).toBe(true)
    // The consumer loads the next record and changes the key in one go.
    tags.state.tags = ['b']
    t.props.formKey = 2
    await vi.waitFor(() => expect(t.api.isDirty).toBe(false))
    await nextTick()
    await sleep(10)
    expect(t.api.isDirty).toBe(false)
    tags.state.tags.push('x')
    expect(t.api.isDirty).toBe(true)
  })

  it('a valuesEqual that ignores surrounding spaces keeps the form clean', async () => {
    const valuesEqual = vi.fn((a: Record<string, unknown>, b: Record<string, unknown>) =>
      String(a.name).trim() === String(b.name).trim())
    const t = mount({ props: { valuesEqual }, slots: { content: () => field('Name', 'name', { defaultValue: 'Ada' }) } })
    await opened(t)
    type('name', ' Ada ')
    expect(t.api.isDirty).toBe(false)
    expect(valuesEqual).toHaveBeenLastCalledWith({ name: 'Ada' }, { name: ' Ada ' })
    type('name', 'Grace')
    expect(t.api.isDirty).toBe(true)
  })

  it('does not count a re-render with an equal value as activity', async () => {
    const tags = tagState()
    const onDirtyInactivity = vi.fn()
    const t = mount({
      props: { getValues: () => ({ tags: tags.state.tags }), dirtyInactivityMs: 100, onDirtyInactivity },
      slots: { content: tags.content },
    })
    await opened(t)
    tags.state.tags.push('x')
    await sleep(60)
    // A new getValues function, as a template arrow makes on every render.
    t.props.getValues = () => ({ tags: tags.state.tags })
    await nextTick()
    await vi.waitFor(() => expect(onDirtyInactivity).toHaveBeenCalledOnce(), { timeout: 90 })
  })

  it('keeps the baseline from a getValues that throws', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
    const tags = tagState()
    let fail = false
    const t = mount({
      props: {
        getValues: () => {
          if (fail) throw new Error('unavailable')
          return tags.state
        },
      },
      slots: { content: tags.content },
    })
    await opened(t)
    tags.state.tags.push('x')
    expect(t.api.isDirty).toBe(true)
    fail = true
    t.api.notifyValueChange()
    expect(t.api.isDirty).toBe(true)
    expect(errors).toHaveBeenCalled()
    errors.mockRestore()
  })

  it('locks submissions out as usual while waiting', async () => {
    const submission = deferred<SubmitResult>()
    const tags = tagState()
    const t = mount({
      props: { getValues: tags.getValues, onSubmit: () => submission.promise },
      slots: { content: tags.content },
    })
    await opened(t)
    tags.state.tags.push('x')
    form().requestSubmit()
    await nextTick()
    expect(t.api.isSubmitting).toBe(true)
    submission.resolve({ status: 'error', errors: { global: ['No'] } })
    await vi.waitFor(() => expect(t.api.isSubmitting).toBe(false))
    expect(t.api.isDirty).toBe(true)
  })

  it('keeps the baseline, its source and isDirty when a recapture throws', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
    const tags = tagState()
    const t = mount({ props: { getValues: tags.getValues }, slots: { content: tags.content } })
    await opened(t)
    tags.state.tags.push('x')
    t.props.getValues = () => {
      throw new Error('unavailable')
    }
    await nextTick()
    t.api.resetDirtyBaseline()
    await sleep(50)
    expect(errors).toHaveBeenCalled()
    expect(t.api.isDirty).toBe(true)
    tags.state.tags.pop()
    t.api.notifyValueChange()
    expect(t.api.isDirty, 'still read from the source of the baseline').toBe(false)
    errors.mockRestore()
  })
})
