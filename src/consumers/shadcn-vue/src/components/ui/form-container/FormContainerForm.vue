<template>
  <!-- Listeners run in both phases so a handler that stops propagation cannot hide a change. -->
  <form
    :id="context.formId" ref="form" :class="formClasses"
    :novalidate="!internals.nativeValidation || undefined"
    :aria-busy="busy" :aria-labelledby="labelledBy" :aria-describedby="describedBy"
    @submit="internals.handleSubmit" @input="internals.handleValueChange"
    @input.capture="internals.handleValueChange" @change="internals.handleValueChange"
    @change.capture="internals.handleValueChange" @reset.capture="internals.handleReset"
  >
    <div
      ref="content" data-fc-region="content" :class="contentClasses"
      :inert="internals.locked"
    >
      <slot name="content" />
    </div>
    <div data-fc-region="notifications" role="status" tabindex="-1">
      <slot name="notifications" />
    </div>
    <div
      v-if="footerInside" :ref="setFooter" data-fc-region="footer"
      class="flex flex-wrap justify-end gap-2"
    >
      <slot name="footer" />
    </div>
  </form>
</template>

<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  onMounted,
  useTemplateRef,
  type ComponentPublicInstance,
  type HTMLAttributes,
} from 'vue'
import { cn } from '@/lib/utils'
import { useFormContainerContext, useInternals } from './context.js'
import { useScrollableTabStop } from './useScrollableTabStop.js'

const props = withDefaults(defineProps<{ openingId: number, contentClass?: HTMLAttributes['class'] }>(), {
  contentClass: undefined,
})

defineSlots<{ content?: () => unknown, notifications?: () => unknown, footer?: () => unknown }>()

const context = useFormContainerContext()
const internals = useInternals()
const formElement = useTemplateRef<HTMLFormElement>('form')
const contentElement = useTemplateRef<HTMLDivElement>('content')

const footerInside = computed(() => internals.footerPlacement === 'insideForm')
const busy = computed(() => internals.locked || undefined)
// Only the inline form is named: a named form inside a dialog would become a landmark.
const labelledBy = computed(() => (internals.positioned ? undefined : context.titleId))
const describedBy = computed(() =>
  !internals.positioned && internals.hasDescription ? context.descriptionId : undefined)

const formClasses = 'flex min-h-0 flex-1 flex-col gap-4'
// The padding keeps focus rings of edge controls from being clipped by the scroll container.
const contentClasses = computed(() => cn('-m-1 min-h-0 flex-1 overflow-y-auto p-1', props.contentClass))

const setFooter = (element: Element | ComponentPublicInstance | null): void => {
  internals.setRegion('footer', element as HTMLElement | null)
}

useScrollableTabStop(contentElement)

onMounted(() => {
  internals.setRegion('content', contentElement.value)
  internals.setForm(formElement.value!, props.openingId)
})
onBeforeUnmount(() => internals.unsetForm(formElement.value!))
</script>
