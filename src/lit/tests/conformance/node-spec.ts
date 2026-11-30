/**
 * Turns the suite's framework-neutral NodeSpec into Lit renderables, the way a consumer's templates
 * would: DOM nodes persist across re-renders, `attrs` are HTML attributes, and re-creating a part
 * re-creates its elements.
 */
import { domAttributes, type NodeSpec } from '@form-container-protocol/conformance'
import { render } from 'lit'
import { Directive, directive } from 'lit/directive.js'

type ElementSpec = Exclude<NodeSpec, string>

class ElementDirective extends Directive {
  private element?: HTMLElement
  private attributes: Record<string, string> = {}
  private handlers: ElementSpec['on'] = {}
  private readonly listening = new Set<string>()

  render(spec: ElementSpec): unknown {
    if (this.element?.localName !== spec.tag) {
      this.element = document.createElement(spec.tag)
      this.attributes = {}
      this.listening.clear()
    }
    const element = this.element
    const next = domAttributes(spec.attrs)
    for (const name of Object.keys(this.attributes)) {
      if (!(name in next)) element.removeAttribute(name)
    }
    for (const [name, value] of Object.entries(next)) {
      if (this.attributes[name] !== value) element.setAttribute(name, value)
    }
    this.attributes = next

    this.handlers = spec.on ?? {}
    for (const type of Object.keys(this.handlers)) {
      if (this.listening.has(type)) continue
      this.listening.add(type)
      element.addEventListener(type, (event) => this.handlers?.[type]?.(event))
    }

    if (spec.children) render(spec.children.map(toRenderable), element)
    return element
  }
}

const elementSpec = directive(ElementDirective)

export function toRenderable(spec: NodeSpec): unknown {
  return typeof spec === 'string' ? spec : elementSpec(spec)
}
