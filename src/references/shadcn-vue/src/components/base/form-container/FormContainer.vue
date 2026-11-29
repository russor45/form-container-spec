<template>
  <component
    :is="shell" v-bind="{ ...$attrs, ...shellProps }" :class="props.class"
    @close-request="machine.closeRequest" @surface-change="setSurfaceMounted"
  >
    <ContainerRegions :content-class="contentClass">
      <!-- A default stands in for an absent slot only (§8.1). Slot fallback content would also
        replace a supplied slot that renders nothing. -->
      <template #header>
        <slot v-if="$slots.header" name="header" v-bind="slotProps" />
        <DefaultHeader v-else />
      </template>
      <template #content>
        <slot name="content" v-bind="slotProps">
          <slot v-bind="slotProps" />
        </slot>
      </template>
      <template #notifications>
        <slot v-if="$slots.notifications" name="notifications" v-bind="slotProps" />
        <DefaultNotifications v-else />
      </template>
      <template #footer>
        <slot v-if="$slots.footer" name="footer" v-bind="slotProps" />
        <DefaultFooter v-else />
      </template>
    </ContainerRegions>
  </component>
</template>

<script setup lang="ts">
import { computed, useSlots } from 'vue'
import { devWarn } from './core/dev.js'
import ContainerRegions from './components/ContainerRegions.vue'
import DefaultFooter from './components/DefaultFooter.vue'
import DefaultHeader from './components/DefaultHeader.vue'
import DefaultNotifications from './components/DefaultNotifications.vue'
import InlineShell from './components/InlineShell.vue'
import PositionedShell from './components/PositionedShell.vue'
import { useFormContainer } from './state/useFormContainer.js'
import type { CloseReason, FormContainerProps, FormContainerSlotProps } from './types.js'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<FormContainerProps>(), {
  onCloseStart: undefined,
  title: undefined,
  mobilePosition: undefined,
  footerPlacement: 'insideForm',
  closeOnSuccess: true,
  preventCloseWhenDirty: false,
  lazy: false,
  debounceMs: 300,
  description: undefined,
  titleLevel: 2,
  mobileBreakpoint: 768,
  closeOnInteractOutside: true,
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

const { context, machine, snapshot, effectivePosition, positioned, setSurfaceMounted, exposed } = useFormContainer(
  props,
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
