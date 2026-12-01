/** Connects the conformance suite to this implementation. */
import {
  domAttributes,
  type ActionCloseReason,
  type Adapter,
  type NodeSpec,
  type SpecProps,
  type SlotData,
  type SlotRenderer,
} from '@form-container-protocol/conformance'
import { createElement, StrictMode, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import {
  FormContainer,
  type FormContainerHandle,
  type FormContainerProps,
} from '../../src/components/base/form-container/index.js'
import '../../playground/styles.css'

/** HTML attributes that React spells differently. */
const REACT_NAMES: Record<string, string> = {
  class: 'className',
  for: 'htmlFor',
  tabindex: 'tabIndex',
  readonly: 'readOnly',
  maxlength: 'maxLength',
  minlength: 'minLength',
  autofocus: 'autoFocus',
}

/** React reads an empty string as `false` for these. */
const BOOLEANS = new Set([
  'autoFocus', 'defaultChecked', 'disabled', 'hidden', 'inert', 'multiple', 'open', 'readOnly', 'required',
])

/** Attributes that describe a control's initial state, so user edits survive re-renders. */
const DEFAULTS: Record<string, string> = { checked: 'defaultChecked' }

const isElement = (spec: NodeSpec): spec is Exclude<NodeSpec, string> => typeof spec !== 'string'

const textOf = (spec: NodeSpec): string =>
  isElement(spec) ? (spec.children ?? []).map(textOf).join('') : spec

/** The values of the options marked `selected`, which are unmarked on the way. */
function takeSelected(children: NodeSpec[], selected: string[]): NodeSpec[] {
  return children.map((child) => {
    if (!isElement(child)) return child
    const { selected: isSelected, ...attrs } = child.attrs ?? {}
    if (isSelected !== undefined && isSelected !== false) {
      selected.push(attrs.value === undefined ? textOf(child).trim() : String(attrs.value))
    }
    return { ...child, attrs, children: child.children && takeSelected(child.children, selected) }
  })
}

function toReactNode(spec: NodeSpec, key: number): ReactNode {
  if (!isElement(spec)) return spec
  const isField = spec.tag === 'input' || spec.tag === 'textarea'
  const isControl = isField || spec.tag === 'select'
  const props: Record<string, unknown> = { key }
  /** The initial text of a field. */
  let initial: string | undefined
  for (const [attribute, value] of Object.entries(domAttributes(spec.attrs))) {
    if (isField && attribute === 'value') {
      initial = value
      continue
    }
    const name = (isControl && DEFAULTS[attribute]) || REACT_NAMES[attribute] || attribute
    props[name] = BOOLEANS.has(name) ? true : value
  }

  let children = spec.children
  if (spec.tag === 'select' && children) {
    const selected: string[] = []
    children = takeSelected(children, selected)
    if (selected.length) props.defaultValue = props.multiple ? selected : selected[0]
  }

  const native = Object.entries(spec.on ?? {}).filter(([event]) => event !== 'click')
  if (spec.on?.click) props.onClick = spec.on.click
  if (native.length || initial !== undefined) {
    props.ref = (element: Element) => {
      // Not `defaultValue`: React also assigns the `value` property when it creates a field, after
      // which a re-render with a new initial value would no longer show.
      if (element instanceof HTMLTextAreaElement && initial !== undefined) element.defaultValue = initial
      else if (initial !== undefined) element.setAttribute('value', initial)
      for (const [event, listener] of native) element.addEventListener(event, listener)
      return () => {
        for (const [event, listener] of native) element.removeEventListener(event, listener)
      }
    }
  }
  return createElement(spec.tag, props, ...(children ? [children.map(toReactNode)] : []))
}

const toReactNodes = (spec: NodeSpec | NodeSpec[]): ReactNode =>
  (Array.isArray(spec) ? spec : [spec]).map(toReactNode)

/** React's scheduled work runs first; the second wait covers a render scheduled from an effect. */
async function flush(): Promise<void> {
  for (let i = 0; i < 2; i++) await new Promise((resolve) => setTimeout(resolve, 0))
}

export const adapter: Adapter = {
  name: 'shadcn React reference',
  capabilities: {
    defaultLabels: { submit: 'Save', cancel: 'Cancel' },
    renderingMode: () => 'overlay',
    outsideInteractionCloses: true,
    retryLabel: 'Try again',
    mobileBreakpoint: 768,
    locateRegion: (container, name) => container.querySelector(`[data-fc-region="${name}"]`),
  },
  async mount({ host, props: initial, slots }) {
    const props: Record<string, unknown> = { ...initial }
    // Part of every slot renderer's closure, so `update()` re-runs them as a consumer's re-render would.
    let revision = 0
    let handle: FormContainerHandle | undefined
    const keepHandle = (value: FormContainerHandle | null): void => {
      if (value) handle = value
    }

    function element(): ReactNode {
      const renderers = Object.fromEntries(
        (Object.entries(slots) as [string, SlotRenderer][]).map(([name, render]) => {
          const current = revision
          const slot = (data: SlotData): ReactNode => {
            void current
            return toReactNodes(render(data))
          }
          return [name === 'content' ? 'children' : name, slot]
        }),
      )
      return (
        <StrictMode>
          <FormContainer {...(props as unknown as FormContainerProps)} {...renderers} ref={keepHandle} />
        </StrictMode>
      )
    }

    const root = createRoot(host)
    flushSync(() => root.render(element()))
    await flush()
    // Kept for reads after unmounting.
    const exposed = handle!

    return {
      update(changes: Partial<SpecProps>) {
        Object.assign(props, changes)
        revision++
        flushSync(() => root.render(element()))
        return flush()
      },
      state: () => ({
        isDirty: exposed.isDirty,
        isSubmitting: exposed.isSubmitting,
        submitResult: exposed.submitResult,
      }),
      actions: {
        resetDirtyBaseline: () => exposed.resetDirtyBaseline(),
        requestClose: (reason: ActionCloseReason) => exposed.requestClose(reason),
        retry: () => exposed.retry(),
        restart: () => exposed.restart(),
      },
      flush,
      async unmount() {
        root.unmount()
      },
    }
  },
}
