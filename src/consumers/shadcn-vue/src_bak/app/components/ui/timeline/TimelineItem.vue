<template>
  <li :class="timelineItemClasses">
    <slot />
  </li>
</template>

<script lang="ts" setup>
import { cn } from '@/utils'
import { computed, inject } from 'vue'

const isHorizontal = inject('horizontal')

const defaultClasses = 'mb-10'
const horizontalClasses = 'mb-6 sm:mb-0 relative'
const verticalClasses = 'ml-6 relative'
const timelineItemClasses = computed(() => {
  return cn(defaultClasses, isHorizontal ? horizontalClasses : verticalClasses)
})
</script>
