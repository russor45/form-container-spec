import { describe, expect, it } from 'vitest'
import { expectMessage } from './console.js'
import { button, form, mount, opened, region, sleep } from './harness.js'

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
