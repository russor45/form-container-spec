<script setup lang="ts">
import { provide } from 'vue'
import { FieldContextKey } from 'vee-validate'
import { FORM_ITEM_INJECTION_KEY } from './injectionKeys'

defineProps<{ name: string, id?: string }>()

const props = defineProps<{ name: string, id?: string }>()

const context = {
  name: props.name,
  id: props.id ?? props.name
}

// Provide field context for useFormField
provide(FieldContextKey, context)
provide(FORM_ITEM_INJECTION_KEY, context.id)

console.log('FormField.vue: Provided FieldContextKey and FORM_ITEM_INJECTION_KEY', context)
</script>

<template>
  <div>
    <slot />
  </div>
</template>