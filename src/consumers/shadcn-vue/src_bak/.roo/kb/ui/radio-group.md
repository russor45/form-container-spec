# UiRadioGroup

Concise technical reference for the ShadCN RadioGroup component and its subcomponents.

## Props

| Name  | Type                | Default | Description                             |
| ----- | ------------------- | ------- | --------------------------------------- |
| class | string              | —       | Tailwind override for root element      |
| ...   | RadioGroupRootProps | —       | All props from `reka-ui` RadioGroupRoot |

## Subcomponents

- **UiRadioGroupItem**: Represents a single radio option.
  - **UiRadioGroupIndicator**: Shows the selected state (checkmark icon).

## Events

| Name | Payload             | Description                              |
| ---- | ------------------- | ---------------------------------------- |
| ...  | RadioGroupRootEmits | All events from `reka-ui` RadioGroupRoot |

## Usage Example

```vue
<template>
  <UiRadioGroup v-model="selected" class="gap-2">
    <UiRadioGroupItem value="option-1" />
    <UiRadioGroupItem value="option-2" />
    <UiRadioGroupItem value="option-3" />
  </UiRadioGroup>
</template>

<script setup lang="ts">
import { ref } from 'vue'
const selected = ref('option-1')
</script>
```
