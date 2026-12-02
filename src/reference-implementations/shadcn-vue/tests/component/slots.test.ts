import { describe, expect, it } from 'vitest'
import { expectMessage } from './console.js'
import { h } from 'vue'
import { Button } from '@/components/ui/button'
import { button, dialog, form, mount, opened, region, sleep } from './harness.js'

// A supplied slot is not an absent one (§8.1), even while it has nothing to show.
describe('a supplied slot that renders nothing', () => {
  it('shows no default notifications', async () => {
    const t = mount({
      props: {
        closeOnSuccess: false,
        onSubmit: () => ({ status: 'error', errors: { global: ['Nope'], fields: { name: 'Taken' } } }),
      },
      slots: { notifications: () => [] },
    })
    await opened(t)

    form().requestSubmit()
    await sleep(50)

    expect(t.api.submitResult?.status).toBe('error')
    expect(region('notifications').textContent).toBe('')
  })

  it('shows no default footer', async () => {
    const t = mount({ slots: { footer: () => [] } })
    await opened(t)

    expect(region('footer').querySelectorAll('button')).toHaveLength(0)
    expect(() => button('Save')).toThrow()
  })

  it('shows no default header', async () => {
    const t = mount({ slots: { header: () => [] } })
    await opened(t)
    await sleep(50)

    expect(region('header').textContent).toBe('')
    // The container reports the heading the slot was required to render.
    expectMessage(/heading/i)
    expectMessage(/DialogTitle/)
  })
})

describe('the footer region', () => {
  it('wraps its buttons instead of letting them overflow a narrow panel (VV-12)', async () => {
    const t = mount({
      props: { position: 'right', style: 'width: 280px; max-width: 280px' } as never,
      slots: {
        footer: () => [
          h(Button, { type: 'button', variant: 'ghost', class: 'mr-auto' }, () => 'Discard changes'),
          h(Button, { type: 'button', variant: 'outline' }, () => 'Start over'),
          h(Button, { type: 'button', variant: 'outline' }, () => 'Cancel'),
          h(Button, { type: 'submit' }, () => 'Create project'),
        ],
      },
    })
    await opened(t)
    const panel = dialog().getBoundingClientRect()
    expect(panel.width).toBeLessThanOrEqual(281)
    for (const element of region('footer').querySelectorAll('button')) {
      const rect = element.getBoundingClientRect()
      expect(rect.left, `${element.textContent}: left edge`).toBeGreaterThanOrEqual(panel.left - 0.5)
      expect(rect.right, `${element.textContent}: right edge`).toBeLessThanOrEqual(panel.right + 0.5)
    }
  })
})
