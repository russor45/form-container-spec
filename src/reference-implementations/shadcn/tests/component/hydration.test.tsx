/** Server markup holds the form itself; after hydration it moves into the surface. */
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { FormContainer } from '../../registry/new-york-v4/ui/form-container/index.js'
import { appendHost, control, form, sleep, track } from './harness.js'

describe('hydration', () => {
  it.each(['inline', 'center'] as const)('hydrates an open %s container without errors', async (position) => {
    const element = (
      <FormContainer position={position} open onOpenChange={() => {}} onSubmit={() => {}}>
        <input name="name" aria-label="Name" defaultValue="Ada" />
      </FormContainer>
    )
    const host = appendHost()
    host.innerHTML = renderToString(element)
    const recovered = vi.fn()
    track(hydrateRoot(host, element, { onRecoverableError: recovered }))
    await vi.waitFor(() => expect(form().closest('[data-fc-surface]')).not.toBeNull())
    await sleep(50)
    expect(document.querySelectorAll('form')).toHaveLength(1)
    await userEvent.fill(control('name'), 'Grace')
    expect(control('name').value).toBe('Grace')
    expect(recovered).not.toHaveBeenCalled()
  })
})
