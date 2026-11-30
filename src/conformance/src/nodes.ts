/** Framework-neutral descriptions of the slot content the suite supplies. */

export type Handlers = Record<string, (event: Event) => void>

export type AttributeValue = string | number | boolean

export interface ElementSpec {
  tag: string
  /** HTML attributes, which describe the initial state. Never DOM properties. */
  attrs?: Record<string, AttributeValue>
  /** Event listeners keyed by DOM event name, for example `click`. */
  on?: Handlers
  children?: NodeSpec[]
}

export type NodeSpec = string | ElementSpec

export interface ElAttributes {
  [name: string]: AttributeValue | Handlers | undefined
  on?: Handlers
}

export function el(tag: string, attrs: ElAttributes = {}, ...children: NodeSpec[]): ElementSpec {
  const { on, ...rest } = attrs
  const spec: ElementSpec = { tag }
  if (Object.keys(rest).length) spec.attrs = rest as Record<string, AttributeValue>
  if (on) spec.on = on
  if (children.length) spec.children = children
  return spec
}

/** Marks nodes as consumer content, so structure and tab-order checks can skip them. */
export function markFixtures(spec: NodeSpec | NodeSpec[]): NodeSpec[] {
  return (Array.isArray(spec) ? spec : [spec]).map(markFixture)
}

function markFixture(spec: NodeSpec): NodeSpec {
  if (typeof spec === 'string') return spec
  const marked: ElementSpec = { ...spec, attrs: { ...spec.attrs, 'data-fcs-fixture': true } }
  if (spec.children) marked.children = spec.children.map(markFixture)
  return marked
}

/** For adapters: `true` is an empty attribute and `false` omits the attribute. */
export function domAttributes(attrs: Record<string, AttributeValue> = {}): Record<string, string> {
  const result: Record<string, string> = {}
  for (const [name, value] of Object.entries(attrs)) {
    if (value === false) continue
    result[name] = value === true ? '' : String(value)
  }
  return result
}
