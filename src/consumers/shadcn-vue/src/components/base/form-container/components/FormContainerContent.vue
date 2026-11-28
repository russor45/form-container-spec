<template>
  <section
    role="region"
    aria-label="Form Content"
    class="form-container-content w-full"
  >
    <slot />
  </section>
</template>

<script setup lang="ts">
import { cn } from '@/lib/utils'

defineProps<{
  class?: string
}>()
</script>

<style scoped>
.form-container-content {
  /* Example styling, adjust as needed for protocol compliance */
  padding: 1rem 0;
}
</style>