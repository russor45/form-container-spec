import { StrictMode } from 'react'
import { flushSync } from 'react-dom'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { FormContainer } from '../../registry/new-york-v4/ui/form-container/index.js'
import { appendHost, createTestRoot, flush, track } from './harness.js'

const element = (title: string) => (
  <StrictMode>
    <FormContainer position="inline" open title={title} onOpenChange={() => {}} onSubmit={() => {}}>
      <input name="name" aria-label={title} />
    </FormContainer>
  </StrictMode>
)

async function expectDistinctIds(): Promise<void> {
  await vi.waitFor(() => expect(document.querySelectorAll('form')).toHaveLength(2))
  await flush()
  const forms = Array.from(document.querySelectorAll('form'))
  const headings = Array.from(document.querySelectorAll('h2'))
  expect(new Set(forms.map((form) => form.id)).size).toBe(2)
  expect(new Set(headings.map((heading) => heading.id)).size).toBe(2)
  forms.forEach((form, index) => expect(form.getAttribute('aria-labelledby')).toBe(headings[index]!.id))
}

describe('ids across React roots (§8.1)', () => {
  it('differ for two client-rendered roots', async () => {
    for (const title of ['One', 'Two']) {
      const { root } = createTestRoot(appendHost())
      flushSync(() => root.render(element(title)))
    }
    await expectDistinctIds()
  })

  // Hydrated roots derive ids from the tree, so identical trees start with identical ids.
  it('differ for two hydrated roots that start from the same ids', async () => {
    const hosts = ['One', 'Two'].map((title) => {
      const host = appendHost()
      host.innerHTML = renderToString(element(title))
      return { host, title }
    })
    const serverIds = hosts.map(({ host }) => host.querySelector('form')!.id)
    expect(serverIds[0]).toBe(serverIds[1])
    for (const { host, title } of hosts) track(hydrateRoot(host, element(title)))
    await vi.waitFor(() => {
      const ids = hosts.map(({ host }) => host.querySelector('form')!.id)
      expect(ids[0]).not.toBe(ids[1])
    })
    await expectDistinctIds()
  })
})
