<script setup lang="ts">
import { defineProps, withDefaults } from 'vue'

interface EditorProps {
  modelValue: string
  config?: Record<string, unknown>
  class?: string
}

const props = withDefaults(defineProps<EditorProps>(), {
  modelValue: '',
  config: undefined,
  class: '',
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()
</script>

<template>
  <umo-editor
    :model-value="modelValue"
    :config="config"
    :class="class"
    @update:modelValue="emit('update:modelValue', $event)"
  />
</template>
