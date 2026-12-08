import { describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import type { Position } from '../../registry/new-york-v4/ui/form-container/index.js'
import { button, closed, control, dialog, flush, form, mount, opened, sleep, type } from './harness.js'

const UNSUFFIXED = /^[^-]+-form$/
const claimedIds = (): number =>
  (globalThis as { [key: symbol]: Set<string> | undefined })[Symbol.for('form-container-spec.ids')]?.size ?? 0

describe('StrictMode double effects', () => {
  it.each(['center', 'right', 'inline'] as Position[])(
    '%s runs open → dirty → submit → success close → reopen once each',
    async (position) => {
      const t = mount({ props: { position, open: false, debounceMs: 10 } })
      t.opener.focus()
      await t.rerender({ open: true })
      await opened(t)
      expect(document.querySelectorAll('form')).toHaveLength(1)
      expect(form().id).toMatch(UNSUFFIXED)
      expect(form().id).toBe(t.api.formId)
      if (position !== 'inline') expect(dialog().contains(document.activeElement)).toBe(true)

      type('name', 'Grace')
      await vi.waitFor(() => expect(t.events.dirtyChange).toHaveBeenCalled())
      await userEvent.click(button('Save'))
      await closed(t)
      await sleep(30)
      expect(t.events.submit).toHaveBeenCalledOnce()
      expect(t.events.openChange.mock.calls).toEqual([[false, { reason: 'success' }]])
      expect(t.events.closeComplete).toHaveBeenCalledOnce()
      expect(t.events.dirtyChange.mock.calls).toEqual([[true], [false]])

      await t.rerender({ open: true })
      await opened(t)
      expect(document.querySelectorAll('form')).toHaveLength(1)
      expect(form().id).toMatch(UNSUFFIXED)
      expect(t.api).toMatchObject({ isDirty: false, isSubmitting: false, submitResult: null })
      expect(control('name').value).toBe('Ada')

      await t.rerender({ open: false })
      await closed(t)
      await sleep(30)
      expect(t.events.closeComplete).toHaveBeenCalledTimes(2)
    },
  )

  it('leaks no id claims across mounts', async () => {
    for (let i = 0; i < 3; i++) {
      const t = mount({ props: { position: 'inline' } })
      await opened(t)
      expect(form().id).toMatch(UNSUFFIXED)
      expect(claimedIds()).toBe(1)
      t.unmount()
      await flush()
      expect(claimedIds()).toBe(0)
      t.host.remove()
      t.opener.remove()
    }
  })
})
