<template>
  <component :is="tag" :id="context.titleId" :class="classes">
    <slot>{{ internals.title }}</slot>
  </component>
</template>

<script setup lang="ts">
import { computed, type HTMLAttributes } from 'vue'
import { cn } from '@/lib/utils'
import { useFormContainerContext, useInternals } from '../composables/context.js'

const props = withDefaults(
  defineProps<{
    /** Heading level; defaults to the container's `titleLevel`. */
    level?: 1 | 2 | 3 | 4 | 5 | 6
    class?: HTMLAttributes['class']
  }>(),
  { level: undefined, class: undefined },
)

defineSlots<{ default?: () => unknown }>()

const context = useFormContainerContext()
const internals = useInternals()
const tag = computed(() => `h${props.level ?? internals.titleLevel}`)
const classes = computed(() => cn('text-lg font-semibold leading-tight', props.class))
</script>
