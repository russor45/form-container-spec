/** React can hide a mounted tree (`<Activity>`, Suspense), which runs effect cleanups without unmounting. */
import { Activity } from 'react'
import { flushSync } from 'react-dom'
import { describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { FormContainer } from '../../registry/new-york-v4/ui/form-container/index.js'
import type { FormContainerHandle, Position, SubmitResult } from '../../registry/new-york-v4/ui/form-container/index.js'
import { appendHost, button, createTestRoot, deferred, region, sleep } from './harness.js'

describe('a container hidden while confirming a close', () => {
  it('applies the answer once it is shown again', async () => {
    const answer = deferred<boolean>()
    const onOpenChange = vi.fn()
    let handle: FormContainerHandle | null = null
    const { root } = createTestRoot(appendHost())
    const render = (mode: 'visible' | 'hidden') =>
      flushSync(() =>
        root.render(
          <Activity mode={mode}>
            <FormContainer
              ref={(value) => {
                if (value) handle = value
              }}
              position="inline"
              open
              onOpenChange={onOpenChange}
              onSubmit={() => {}}
              onCloseStart={() => answer.promise}
            >
              <input name="name" aria-label="Name" />
            </FormContainer>
          </Activity>,
        ),
      )

    render('visible')
    await vi.waitFor(() => expect(handle?.state).toBe('idle'))
    await userEvent.click(button('Cancel'))
    expect(handle!.state).toBe('confirmingClose')

    render('hidden')
    await sleep(20)
    answer.resolve(true)
    await sleep(20)
    render('visible')

    await vi.waitFor(() => expect(handle!.state).toBe('idle'))
    expect(onOpenChange.mock.calls).toEqual([[false, { reason: 'cancel' }]])
  })
})

describe('a container hidden while submitting', () => {
  it.each(['inline', 'center'] as Position[])('settles the %s submission once it is shown again', async (position) => {
    const gate = deferred<SubmitResult>()
    let handle: FormContainerHandle | null = null
    const { root } = createTestRoot(appendHost())
    const render = (mode: 'visible' | 'hidden') =>
      flushSync(() =>
        root.render(
          <Activity mode={mode}>
            <FormContainer
              ref={(value) => {
                if (value) handle = value
              }}
              position={position}
              open
              onOpenChange={() => {}}
              onSubmit={() => gate.promise}
            >
              <input name="name" aria-label="Name" />
            </FormContainer>
          </Activity>,
        ),
      )

    render('visible')
    await vi.waitFor(() => expect(handle?.state).toBe('idle'))
    await sleep(50)
    await userEvent.click(button('Save'))
    expect(handle!.isSubmitting).toBe(true)

    render('hidden')
    await sleep(20)
    gate.resolve({ status: 'blocked', reason: 'Not now.' })
    await sleep(20)
    render('visible')

    await vi.waitFor(() => expect(handle!.isSubmitting).toBe(false))
    expect(handle!.state).toBe('idle')
    await vi.waitFor(() => expect(region('notifications').textContent).toContain('Not now.'))
  })
})
