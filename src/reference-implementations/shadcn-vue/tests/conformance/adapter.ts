/** Connects the conformance suite to this implementation. */
import {
  domAttributes,
  type ActionCloseReason,
  type Adapter,
  type NodeSpec,
  type SpecProps,
  type SlotData,
  type SlotRenderer,
} from '@form-container-spec/conformance'
import { createApp, h, nextTick, reactive, ref, shallowRef, type Component, type Slots, type VNodeChild } from 'vue'
import { FormContainer, type FormContainerExposed } from '../../registry/new-york-v4/ui/form-container/index.js'
import '../../playground/styles.css'

type Instance = FormContainerExposed

/** `^name` forces an attribute, so user edits survive re-renders and values are dirty-tracking defaults. */
function toVNode(spec: NodeSpec): VNodeChild {
  if (typeof spec === 'string') return spec
  const props: Record<string, unknown> = {}
  for (const [name, value] of Object.entries(domAttributes(spec.attrs))) {
    // Vue sets `multiple` while creating a <select>, before its options, only under the plain name.
    props[spec.tag === 'select' && name === 'multiple' ? name : `^${name}`] = value
  }
  for (const [event, listener] of Object.entries(spec.on ?? {})) {
    props[`on${event.charAt(0).toUpperCase()}${event.slice(1)}`] = listener
  }
  return h(spec.tag, props, spec.children?.map(toVNode))
}

const toVNodes = (spec: NodeSpec | NodeSpec[]): VNodeChild =>
  (Array.isArray(spec) ? spec : [spec]).map(toVNode)

export const adapter: Adapter = {
  name: 'shadcn-vue reference',
  capabilities: {
    defaultLabels: { submit: 'Save', cancel: 'Cancel' },
    renderingMode: () => 'overlay',
    outsideInteractionCloses: true,
    retryLabel: 'Try again',
    mobileBreakpoint: 768,
    locateRegion: (container, name) => container.querySelector(`[data-fc-region="${name}"]`),
    customFormValues: true,
  },
  async mount({ host, props: initial, slots }) {
    const props = reactive<Record<string, unknown>>({ ...initial })
    // Read by every slot, so `update()` re-runs the renderers as a consumer's re-render would.
    const revision = ref(0)
    const instance = shallowRef<Instance>()
    const vueSlots = Object.fromEntries(
      (Object.entries(slots) as [string, SlotRenderer][]).map(([name, render]) => [
        name,
        (data: SlotData) => {
          void revision.value
          return toVNodes(render(data))
        },
      ]),
    )

    const app = createApp({
      render: () =>
        h(FormContainer as Component, { ref: instance, ...props }, vueSlots as unknown as Slots),
    })
    app.mount(host)
    await nextTick()

    const api = (): Instance => instance.value!
    // The ref is cleared on unmount, so keep the last instance for late reads.
    const exposed = api()

    return {
      update(changes: Partial<SpecProps>) {
        Object.assign(props, changes)
        revision.value++
        return nextTick()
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
        notifyValueChange: () => exposed.notifyValueChange(),
      },
      flush: () => nextTick(),
      async unmount() {
        app.unmount()
      },
    }
  },
}
