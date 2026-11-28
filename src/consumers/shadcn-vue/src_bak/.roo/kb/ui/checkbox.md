# UiCheckbox

Concise technical reference for the ShadCN Checkbox component and its subcomponents.

## Props

| Name     | Type              | Default | Description                           |
| -------- | ----------------- | ------- | ------------------------------------- |
| class    | string            | —       | Tailwind override for root element    |
| checked  | boolean           | —       | Checkbox checked state                |
| disabled | boolean           | false   | Disables the checkbox                 |
| ...      | CheckboxRootProps | —       | All props from `reka-ui` CheckboxRoot |

## Subcomponents

- **UiCheckboxIndicator**: Renders the checkmark or indicator inside the checkbox.

## Events

| Name   | Payload | Description                        |
| ------ | ------- | ---------------------------------- |
| change | boolean | Emitted when checked state changes |

## Usage Example

```vue
<template>
  <UiCheckbox v-model="isChecked" class="mr-2" />
</template>

<script setup lang="ts">
import { ref } from 'vue'
const isChecked = ref(false)
</script>
```
