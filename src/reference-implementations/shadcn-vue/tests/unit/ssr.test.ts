import { renderToString } from '@vue/server-renderer'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, h } from 'vue'
import FormContainer from '../../registry/new-york-v4/ui/form-container/FormContainer.vue'
import type { Position } from '../../registry/new-york-v4/ui/form-container/types.js'

const render = (position: Position, open: boolean): Promise<string> => {
  const app = createSSRApp(() =>
    h(FormContainer, { position, open, onSubmit: () => {} }, { content: () => h('input', { name: 'name' }) }))
  return renderToString(app)
}

describe('server rendering', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders an open inline container, labelled, without browser globals', async () => {
    const warn = vi.spyOn(console, 'warn')
    expect(typeof window).toBe('undefined')
    const html = await render('inline', true)
    const titleId = /<h2 id="([^"]+)"/.exec(html)?.[1]
    expect(titleId).toBeTruthy()
    expect(html).toContain(`aria-labelledby="${titleId}"`)
    expect(html).toContain('name="name"')
    expect(warn).not.toHaveBeenCalled()
  })

  it('produces the same ids on every server render, so hydration matches', async () => {
    expect(await render('inline', true)).toBe(await render('inline', true))
  })

  it.each(['center', 'right'] as const)('renders a %s container without throwing', async (position) => {
    await expect(render(position, true)).resolves.not.toContain('<form')
  })

  it('renders nothing for a closed container', async () => {
    await expect(render('inline', false)).resolves.not.toContain('<form')
  })
})
