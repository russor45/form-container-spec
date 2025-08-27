# UiNumberField

Concise technical reference for the ShadCN NumberField component and its subcomponents.

## Props

| Name         | Type   | Default | Description                        |
| ------------ | ------ | ------- | ---------------------------------- |
| modelValue   | number | —       | Input value (v-model)              |
| defaultValue | number | —       | Initial value                      |
| min          | number | —       | Minimum allowed value              |
| max          | number | —       | Maximum allowed value              |
| step         | number | 1       | Step increment                     |
| class        | string | —       | Tailwind override for root element |

## Subcomponents

None.

## Events

| Name              | Payload | Description                |
| ----------------- | ------- | -------------------------- |
| update:modelValue | number  | Emitted when value changes |

## Usage Example

```vue
<template>
  <UiNumberField v-model="quantity" :min="0" :max="10" class="w-32" />
</template>

<script setup lang="ts">
import { ref } from 'vue'
const quantity = ref(1)
</script>
```
