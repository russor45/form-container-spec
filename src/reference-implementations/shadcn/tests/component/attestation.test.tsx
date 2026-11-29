/** Requirements the conformance suite cannot check, attested here (see CONFORMANCE.md). */
import { describe, expect, it, vi } from 'vitest'
import { expectMessage } from './console.js'
import { mount, opened, region } from './harness.js'

describe('manual requirements', () => {
  it.each([
    ['center', 'inline'],
    ['inline', 'bottom'],
  ] as const)('§5 warns when %s is mixed with a mobilePosition of %s', async (position, mobilePosition) => {
    const t = mount({ props: { position, mobilePosition } })
    await vi.waitFor(() => expect(t.api.state).toBe('idle'))
    await opened(t)
    expectMessage(/mix inline with a positioned value/)
    expect(t.api.effectivePosition).toBe(position)
  })

  it.each([
    ['center', 'inline'],
    ['inline', 'center'],
  ] as const)('does not warn when a closed container opens as %s becomes %s', async (before, after) => {
    const t = mount({ props: { position: before, open: false } })
    await t.rerender({ position: after, open: true })
    await opened(t)
  })

  it('warns when an open container changes between inline and positioned', async () => {
    const t = mount()
    await opened(t)
    await t.rerender({ position: 'inline' })
    await vi.waitFor(() => expectMessage(/Changing between inline and positioned/))
  })

  it.each(['center', 'inline'] as const)('§8.1 renders the regions of a %s container as plain div elements', async (position) => {
    const t = mount({ props: { position } })
    await opened(t)
    for (const name of ['header', 'content', 'notifications', 'footer'] as const) {
      expect(region(name).tagName, name).toBe('DIV')
    }
    expect(region('header').getAttribute('role')).toBeNull()
    expect(region('footer').getAttribute('role')).toBeNull()
  })
})
