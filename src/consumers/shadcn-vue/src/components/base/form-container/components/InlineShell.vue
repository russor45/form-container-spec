<template>
  <!-- `tabindex="-1"` gives focus somewhere to stay while the content is inert. -->
  <div v-if="open" :class="classes" tabindex="-1">
    <slot />
  </div>
</template>

<script setup lang="ts">
import { computed, type HTMLAttributes } from 'vue'
import { cn } from '@/lib/utils'

const props = withDefaults(defineProps<{ open: boolean, class?: HTMLAttributes['class'] }>(), { class: undefined })

defineSlots<{ default?: () => unknown }>()

const classes = computed(() => cn('flex flex-col gap-4 outline-none', props.class))
</script>
