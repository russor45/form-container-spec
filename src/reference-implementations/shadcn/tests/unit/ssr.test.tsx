import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { FormContainer } from '../../registry/new-york-v4/ui/form-container/form-container.js'
import type { Position } from '../../registry/new-york-v4/ui/form-container/types.js'

const render = (position: Position, open: boolean): string =>
  renderToString(
    <FormContainer position={position} open={open} onOpenChange={() => {}} onSubmit={() => {}}>
      <input name="name" />
    </FormContainer>,
  )

describe('server rendering', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders an open inline container, labelled, without browser globals', () => {
    const warn = vi.spyOn(console, 'warn')
    const error = vi.spyOn(console, 'error')
    expect(typeof window).toBe('undefined')
    const html = render('inline', true)
    const titleId = /<h2[^>]* id="([^"]+)"/.exec(html)?.[1] ?? /<h2 id="([^"]+)"/.exec(html)?.[1]
    expect(titleId).toBeTruthy()
    expect(html).toContain(`aria-labelledby="${titleId}"`)
    expect(html).toContain('name="name"')
    expect(warn).not.toHaveBeenCalled()
    expect(error).not.toHaveBeenCalled()
  })

  it('produces the same ids on every server render, so hydration matches', () => {
    expect(render('inline', true)).toBe(render('inline', true))
  })

  it.each(['center', 'right'] as const)('renders a %s container without throwing', (position) => {
    expect(render(position, true)).not.toContain('<form')
  })

  it('renders nothing for a closed container', () => {
    expect(render('inline', false)).not.toContain('<form')
  })
})
