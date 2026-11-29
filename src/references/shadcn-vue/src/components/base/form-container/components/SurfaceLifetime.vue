<template>
  <slot />
</template>

<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'

// reka's Presence unmounts the dialog content only after its exit animation, so the
// lifetime of a child tells when the exit transition has completed (#12).
const emit = defineEmits<{ change: [mounted: boolean] }>()

defineSlots<{ default?: () => unknown }>()

onMounted(() => emit('change', true))
onUnmounted(() => emit('change', false))
</script>
