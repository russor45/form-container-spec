<template>
  <div :class="classes">
    <slot />
  </div>
</template>

<script setup lang="ts">
import { computed, type HTMLAttributes } from 'vue'
import { cn } from '@/lib/utils'

const props = withDefaults(defineProps<{ class?: HTMLAttributes['class'] }>(), { class: undefined })

defineSlots<{ default?: () => unknown }>()

const classes = computed(() => cn('flex flex-col gap-3', props.class))
</script>
