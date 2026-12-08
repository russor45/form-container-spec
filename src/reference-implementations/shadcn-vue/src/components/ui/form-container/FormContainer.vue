<template>
  <component
    :is="shell" v-bind="{ ...$attrs, ...shellProps }" :class="props.class"
    @close-request="machine.closeRequest" @surface-change="setSurfaceMounted" @return-focus="surface.returnFocus"
    @focus-ready="surface.focusReady"
  >
    <SurfaceHost v-if="surface.element.value" @attach="surface.attach" @detach="surface.detach" />
    <!-- On the server, and while hydrating, there is no surface and the shell renders the regions. -->
    <component :is="renderRegions()" v-else />
  </component>
  <!-- The regions are rendered once, into an element that moves from shell to shell, so a change
    between inline and positioned keeps the form (§10.1). -->
  <Teleport v-if="surface.element.value && rendered" :to="surface.element.value">
    <component :is="renderRegions()" />
  </Teleport>
</template>

<script setup lang="ts" generic="TValues extends Record<string, unknown> = FormValues">
import { computed, h, useSlots, type VNode } from 'vue'
import { devWarn } from './dev.js'
import ContainerRegions from './ContainerRegions.vue'
import DefaultFooter from './DefaultFooter.vue'
import DefaultHeader from './DefaultHeader.vue'
import DefaultNotifications from './DefaultNotifications.vue'
import InlineShell from './InlineShell.vue'
import PositionedShell from './PositionedShell.vue'
import SurfaceHost from './SurfaceHost.vue'
import { useFormContainer } from './useFormContainer.js'
import type { CloseReason, FormContainerProps, FormContainerSlotProps, FormValues } from './types.js'
import type { ResolvedProps } from './useFormContainer.js'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<FormContainerProps<TValues>>(), {
  getValues: undefined,
  valuesEqual: undefined,
  onCloseStart: undefined,
  onDirtyInactivity: undefined,
  title: undefined,
  formKey: undefined,
  mobilePosition: undefined,
  footerPlacement: 'insideForm',
  closeOnSuccess: true,
  preventCloseWhenDirty: false,
  lazy: false,
  debounceMs: 300,
  dirtyInactivityMs: undefined,
  description: undefined,
  titleLevel: 2,
  mobileBreakpoint: 768,
  closeOnInteractOutside: true,
  nativeValidation: true,
  labels: undefined,
  class: undefined,
  contentClass: undefined,
})

const emit = defineEmits<{
  openChange: [open: false, details: { reason: CloseReason }]
  'update:open': [open: false]
  dirtyChange: [isDirty: boolean]
  closeComplete: []
}>()

defineSlots<{
  header?: (props: FormContainerSlotProps) => unknown
  content?: (props: FormContainerSlotProps) => unknown
  /** Used when there is no `content` slot. */
  default?: (props: FormContainerSlotProps) => unknown
  notifications?: (props: FormContainerSlotProps) => unknown
  footer?: (props: FormContainerSlotProps) => unknown
}>()

const slots = useSlots()
if (!slots.content && !slots.default) devWarn('FormContainer needs a content slot (or a default slot).')

const { context, machine, snapshot, effectivePosition, positioned, setSurfaceMounted, surface, exposed } = useFormContainer(
  // The values' type only matters to the consumer; the container handles them as opaque data.
  props as unknown as ResolvedProps,
  {
    openChange: (reason) => {
      emit('openChange', false, { reason })
      emit('update:open', false)
    },
    dirtyChange: (isDirty) => emit('dirtyChange', isDirty),
    closeComplete: () => emit('closeComplete'),
  },
  slots,
)

const slotProps = computed<FormContainerSlotProps>(() => ({ ...context }))

const isOpen = computed(() =>
  snapshot.state === 'idle' || snapshot.state === 'submitting' || snapshot.state === 'confirmingClose')

// A positioned container keeps its content through the exit transition.
const rendered = computed(() => isOpen.value || (positioned.value && snapshot.state === 'closing'))

// A default stands in for an absent slot only (§8.1): a supplied slot may render nothing.
const renderRegions = (): VNode =>
  h(ContainerRegions, { contentClass: props.contentClass }, {
    header: () => (slots.header ? slots.header(slotProps.value) : h(DefaultHeader)),
    content: () => (slots.content ?? slots.default)?.(slotProps.value),
    notifications: () => (slots.notifications ? slots.notifications(slotProps.value) : h(DefaultNotifications)),
    footer: () => (slots.footer ? slots.footer(slotProps.value) : h(DefaultFooter)),
  })

const shell = computed(() => (positioned.value ? PositionedShell : InlineShell))

const shellProps = computed(() =>
  effectivePosition.value === 'inline'
    ? { open: isOpen.value }
    : {
        open: isOpen.value,
        position: effectivePosition.value,
        closeOnInteractOutside: props.closeOnInteractOutside,
      })

defineExpose(exposed)
</script>
