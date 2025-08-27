# UiInput

Concise technical reference for the ShadCN Input component.

## Props

| Name         | Type                 | Default | Description                        |
| ------------ | -------------------- | ------- | ---------------------------------- |
| modelValue   | string &#124; number | —       | Input value (v-model)              |
| defaultValue | string &#124; number | —       | Initial value                      |
| class        | string               | —       | Tailwind override for root element |

## Subcomponents

None.

## Events

| Name              | Payload              | Description                |
| ----------------- | -------------------- | -------------------------- |
| update:modelValue | string &#124; number | Emitted when value changes |

## Usage Example

```vue
<template>
  <UiInput v-model="value" class="w-full" />
</template>

<script setup lang="ts">
import { ref } from 'vue'
const value = ref('')
</script>
```
