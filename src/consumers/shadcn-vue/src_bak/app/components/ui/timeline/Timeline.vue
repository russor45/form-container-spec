<template>
  <ol
    :class="timelineClasses"
    v-bind="$attrs"
    aria-label="Timeline"
    role="list"
  >
    <slot />
  </ol>
</template>

<script setup lang="ts">
import { computed, provide } from 'vue'
import type { Slots } from 'vue'
import { cn } from '@/lib/utils'

/**
 * TimelineProps
 * @property horizontal - If true, renders timeline horizontally.
 * @property class - Tailwind CSS classes for custom styling.
 *
 * @slot default - Timeline items (typed as Vue slots).
 */
interface TimelineProps {
  /** Render timeline horizontally */
  horizontal?: boolean
  /** Tailwind CSS classes for custom styling */
  class?: string
}

// Type Vue slots for documentation and tooling
const slots = defineSlots<{
  default: Slots['default']
}>()

const props = withDefaults(defineProps<TimelineProps>(), {
  horizontal: false,
  class: '',
})

provide('horizontal', props.horizontal)

const defaultClasses = 'relative border-gray-300 dark:border-gray-700'
const verticalClasses = 'border-l'
const horizontalClasses = 'flex'

const timelineClasses = computed(() =>
  cn(
    defaultClasses,
    props.horizontal ? horizontalClasses : verticalClasses,
    props.class,
  ),
)
</script>
