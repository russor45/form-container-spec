/** Server markup holds the form itself; after hydration it moves into the surface. */
import { renderToString } from '@vue/server-renderer'
import { describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { createSSRApp, h } from 'vue'
import { FormContainer } from '../../registry/new-york-v4/ui/form-container/index.js'
import { control, form, sleep } from './harness.js'

describe('hydration', () => {
  it.each(['inline', 'center'] as const)('hydrates an open %s container without errors', async (position) => {
    const create = () =>
      createSSRApp(() =>
        h(FormContainer, { position, open: true, onSubmit: () => {} }, {
          content: () => h('input', { name: 'name', 'aria-label': 'Name' }),
        }))
    const host = document.createElement('div')
    document.body.append(host)
    host.innerHTML = await renderToString(create())
    // A real server render claims no ids; this one ran in the browser, so its claims are dropped.
    Reflect.deleteProperty(globalThis, Symbol.for('form-container-spec.ids'))
    const app = create()
    app.mount(host)
    try {
      await vi.waitFor(() => expect(form().closest('[data-fc-surface]')).not.toBeNull())
      await sleep(50)
      expect(document.querySelectorAll('form')).toHaveLength(1)
      await userEvent.fill(control('name'), 'Grace')
      expect(control('name').value).toBe('Grace')
    } finally {
      app.unmount()
    }
  })
})
