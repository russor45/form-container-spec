<template>
  <div ref="host" class="contents" />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef } from 'vue'

// The shell's empty place for the surface that holds the regions.
const emit = defineEmits<{ attach: [host: HTMLElement], detach: [] }>()
const host = useTemplateRef<HTMLDivElement>('host')

onMounted(() => emit('attach', host.value!))
// Before the unmount, while this element is still in the document and focus can be read.
onBeforeUnmount(() => emit('detach'))
</script>
