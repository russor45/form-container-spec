/**
 * Renders the suite's framework-neutral `NodeSpec` slot content into the DOM, patching in place the way a
 * consumer's re-render would. Attributes are only ever set as attributes, never as DOM properties.
 */
import { Directive, ElementRef, inject, input, OnChanges, OnDestroy, Renderer2 } from '@angular/core'
import { domAttributes, type ElementSpec, type NodeSpec, type SlotData, type SlotRenderer } from '@form-container-protocol/conformance'

interface Rendered {
  tag: string | null
  node: Node
  attrs: Record<string, string>
  handlers: Record<string, (event: Event) => void>
  listeners: Map<string, () => void>
  children: Rendered[]
}

@Directive({ selector: '[fcsNodes]' })
export class NodesDirective implements OnChanges, OnDestroy {
  readonly fcsNodes = input.required<SlotRenderer>()
  readonly fcsNodesData = input.required<SlotData>()
  /** Bumped by the consumer on each re-render, so that unchanged slot data is rendered again too. */
  readonly fcsNodesVersion = input.required<number>()

  private readonly renderer = inject(Renderer2)
  private readonly anchor: Node = inject(ElementRef).nativeElement
  private rendered: Rendered[] = []

  ngOnChanges(): void {
    const output = this.fcsNodes()(this.fcsNodesData())
    const parent = this.anchor.parentNode!
    this.rendered = this.patch(parent, this.anchor, this.rendered, Array.isArray(output) ? output : [output])
  }

  ngOnDestroy(): void {
    for (const item of this.rendered) this.remove(item)
    this.rendered = []
  }

  private patch(parent: Node, before: Node | null, old: Rendered[], specs: NodeSpec[]): Rendered[] {
    const next = specs.map((spec, index) => {
      const current = old[index]
      const tag = typeof spec === 'string' ? null : spec.tag
      if (current && current.tag === tag) {
        this.update(current, spec)
        return current
      }
      const created = this.create(spec)
      parent.insertBefore(created.node, current?.node ?? before)
      if (current) this.remove(current)
      return created
    })
    for (const extra of old.slice(specs.length)) this.remove(extra)
    return next
  }

  private create(spec: NodeSpec): Rendered {
    const empty = { attrs: {}, handlers: {}, listeners: new Map<string, () => void>(), children: [] }
    if (typeof spec === 'string') return { tag: null, node: this.renderer.createText(spec), ...empty }
    const node: Element = this.renderer.createElement(spec.tag)
    const item: Rendered = { tag: spec.tag, node, ...empty }
    this.update(item, spec)
    return item
  }

  private update(item: Rendered, spec: NodeSpec): void {
    if (typeof spec === 'string') {
      if (item.node.textContent !== spec) item.node.textContent = spec
      return
    }
    this.updateElement(item, item.node as Element, spec)
  }

  private updateElement(item: Rendered, element: Element, spec: ElementSpec): void {
    const attrs = domAttributes(spec.attrs)
    for (const name of Object.keys(item.attrs)) {
      if (!(name in attrs)) element.removeAttribute(name)
    }
    for (const [name, value] of Object.entries(attrs)) {
      if (item.attrs[name] !== value) element.setAttribute(name, value)
    }
    item.attrs = attrs

    item.handlers = spec.on ?? {}
    for (const type of Object.keys(item.handlers)) {
      if (item.listeners.has(type)) continue
      item.listeners.set(type, this.renderer.listen(element, type, (event: Event) => {
        item.handlers[type]?.(event)
      }))
    }

    // Children are added before the element is inserted, after its own attributes (`<select multiple>`).
    item.children = this.patch(element, null, item.children, spec.children ?? [])
  }

  private remove(item: Rendered): void {
    for (const unlisten of item.listeners.values()) unlisten()
    for (const child of item.children) this.remove(child)
    item.node.parentNode?.removeChild(item.node)
  }
}
