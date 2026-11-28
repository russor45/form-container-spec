<template>
  <div :class="classes">
    <slot />
  </div>
</template>

<script lang="ts" setup>
import { computed, inject } from 'vue'
import { cn } from '@/lib/utils'

const isHorizontal = inject('horizontal')
const classes = computed(() => cn(isHorizontal ? 'mt-3 sm:pr-8' : ''))
</script>
