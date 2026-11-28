# UiPinInput

Concise technical reference for the ShadCN PinInput component and its subcomponents.

## Props

| Name       | Type                 | Default | Description                            |
| ---------- | -------------------- | ------- | -------------------------------------- |
| modelValue | string &#124; number | —       | PIN value (v-model)                    |
| length     | number               | 4       | Number of PIN digits                   |
| disabled   | boolean              | false   | Disables all input slots               |
| mask       | boolean              | false   | Masks input characters                 |
| class      | string               | —       | Tailwind override for root element     |
| ...        | PinInputGroupProps   | —       | All props from `reka-ui` PinInputGroup |

## Subcomponents

- **UiPinInputGroup**: Root container for PIN input slots.
- **UiPinInputSlot**: Individual input field for each digit.
- **UiPinInputSeparator**: Visual separator between slots.

## Events

| Name              | Payload              | Description                    |
| ----------------- | -------------------- | ------------------------------ |
| update:modelValue | string &#124; number | Emitted when PIN value changes |

## Usage Example

```vue
<template>
  <UiPinInput v-model="pin" :length="6" mask />
</template>

<script setup lang="ts">
import { ref } from 'vue'
const pin = ref('')
</script>
```
