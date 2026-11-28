<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { cn } from '@/lib/utils'

const props = defineProps<{
  class?: HTMLAttributes['class']
  selected?: boolean
}>()
</script>

<template>
  <li
    :class="
      cn(
        'cursor-pointer rounded-md transition-colors',
        props.selected
          ? 'rounded-md bg-primary text-primary-foreground'
          : 'hover:rounded-md hover:bg-muted',
        props.class,
      )
    "
  >
    <slot />
  </li>
</template>
