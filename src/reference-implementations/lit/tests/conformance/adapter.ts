import type {
  Adapter,
  SlotRenderer as SuiteRenderer,
  Slots as SuiteSlots,
} from '@form-container-spec/conformance'
import '../../src/index.js'
import type { FcsFormContainer, SlotRenderer, Slots } from '../../src/index.js'
import { toRenderable } from './node-spec.js'

const wrap =
  (renderer: SuiteRenderer): SlotRenderer =>
  (data) => {
    const spec = renderer(data)
    return (Array.isArray(spec) ? spec : [spec]).map(toRenderable)
  }

/** A new object each time, so assigning it re-runs the renderers. */
function toSlots(slots: SuiteSlots): Slots {
  const result: Slots = { content: wrap(slots.content) }
  if (slots.header) result.header = wrap(slots.header)
  if (slots.footer) result.footer = wrap(slots.footer)
  if (slots.notifications) result.notifications = wrap(slots.notifications)
  return result
}

/** Assigns only the props that were given; `title` maps to the idiomatic `formTitle` (A-03). */
function assign(element: FcsFormContainer, props: object): void {
  for (const [key, value] of Object.entries(props)) {
    Reflect.set(element, key === 'title' ? 'formTitle' : key, value)
  }
}

export const adapter: Adapter = {
  name: 'lit',
  capabilities: {
    defaultLabels: { submit: 'Save', cancel: 'Cancel' },
    renderingMode: () => 'overlay',
    outsideInteractionCloses: true,
    mobileBreakpoint: 768,
    retryLabel: 'Retry',
    locateRegion: (container, name) => container.querySelector(`[data-fcs-region="${name}"]`),
    customFormValues: true,
  },
  async mount({ host, props, slots }) {
    const element = document.createElement('fcs-form-container')
    assign(element, props)
    element.slots = toSlots(slots)
    host.append(element)
    await element.updateComplete

    return {
      async update(changes) {
        assign(element, changes)
        element.slots = toSlots(slots)
        await element.updateComplete
      },
      state: () => ({
        isDirty: element.isDirty,
        isSubmitting: element.isSubmitting,
        submitResult: element.submitResult,
      }),
      actions: {
        resetDirtyBaseline: () => element.resetDirtyBaseline(),
        requestClose: (reason) => element.requestClose(reason),
        retry: () => element.retry(),
        restart: () => element.restart(),
        notifyValueChange: () => element.notifyValueChange(),
      },
      async flush() {
        await element.updateComplete
      },
      async unmount() {
        element.remove()
        await Promise.resolve()
      },
    }
  },
}
