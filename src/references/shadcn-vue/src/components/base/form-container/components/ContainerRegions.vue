<template>
  <div :ref="setHeader" data-fc-region="header">
    <slot name="header" />
  </div>
  <!-- Keyed per opening, so values held by the DOM never carry into a later opening (§8). -->
  <FormContainerForm :key="internals.openingId" :opening-id="internals.openingId" :content-class="contentClass">
    <template #content>
      <slot name="content" />
    </template>
    <template #notifications>
      <slot name="notifications" />
    </template>
    <template #footer>
      <slot name="footer" />
    </template>
  </FormContainerForm>
  <div
    v-if="footerOutside" :ref="setFooter" data-fc-region="footer"
    class="flex justify-end gap-2"
  >
    <slot name="footer" />
  </div>
</template>

<script setup lang="ts">
import { computed, type ComponentPublicInstance, type HTMLAttributes } from 'vue'
import { useInternals } from '../composables/context.js'
import FormContainerForm from './FormContainerForm.vue'

withDefaults(defineProps<{ contentClass?: HTMLAttributes['class'] }>(), { contentClass: undefined })

defineSlots<{
  header?: () => unknown
  content?: () => unknown
  notifications?: () => unknown
  footer?: () => unknown
}>()

const internals = useInternals()
const footerOutside = computed(() => internals.footerPlacement === 'outsideForm')

type RefTarget = Element | ComponentPublicInstance | null
const setHeader = (element: RefTarget): void => internals.setRegion('header', element as HTMLElement | null)
const setFooter = (element: RefTarget): void => internals.setRegion('footer', element as HTMLElement | null)
</script>
