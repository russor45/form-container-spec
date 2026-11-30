/** Consumer content the suite supplies. Fixtures obey the consumer requirements of the specification. */
import type { SlotRenderer } from './adapter.js'
import { el, type ElementSpec, type NodeSpec } from './nodes.js'

export function field(label: string, name: string, attrs: Record<string, string | number | boolean> = {}): ElementSpec {
  return el('label', {}, label, el('input', { name, ...attrs }))
}

export const defaultContent: SlotRenderer = () => [
  field('Name', 'name', { value: 'Ada' }),
  field('Email', 'email'),
]

export const content = (...nodes: NodeSpec[]): SlotRenderer => () => nodes

export function fixtureButton(
  id: string,
  onClick?: () => void,
  attrs: Record<string, string | number | boolean> = {},
): ElementSpec {
  return el(
    'button',
    { type: 'button', 'data-fcs-id': id, ...attrs, ...(onClick ? { on: { click: onClick } } : {}) } as never,
    id,
  )
}
