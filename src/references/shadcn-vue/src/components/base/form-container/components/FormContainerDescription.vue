<template>
  <p :id="context.descriptionId" :class="classes">
    <slot />
  </p>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, type HTMLAttributes } from 'vue'
import { cn } from '@/lib/utils'
import { useFormContainerContext, useInternals } from '../composables/context.js'

const props = withDefaults(defineProps<{ class?: HTMLAttributes['class'] }>(), { class: undefined })

defineSlots<{ default?: () => unknown }>()

const context = useFormContainerContext()
const internals = useInternals()
const classes = computed(() => cn('text-sm text-muted-foreground', props.class))

let unregister: (() => void) | undefined
onMounted(() => {
  unregister = internals.registerDescription()
})
onBeforeUnmount(() => unregister?.())
</script>
