# UiSlider

Concise technical reference for the ShadCN Slider component and its subcomponents.

## Props

| Name        | Type             | Default      | Description                                   |
| ----------- | ---------------- | ------------ | --------------------------------------------- |
| class       | string           | —            | Tailwind override for root element            |
| modelValue  | number\|number[] | —            | Current slider value (single or range)        |
| min         | number           | 0            | Minimum allowed value                         |
| max         | number           | 100          | Maximum allowed value                         |
| step        | number           | 1            | Step increment                                |
| orientation | string           | "horizontal" | Slider direction ("horizontal" or "vertical") |
| disabled    | boolean          | false        | Disables the slider                           |
| ...         | SliderRootProps  | —            | All props from `reka-ui` SliderRoot           |

## Subcomponents

- **UiSliderTrack**: Visual track for the slider.
- **UiSliderRange**: Filled range between thumbs.
- **UiSliderThumb**: Draggable handle for value selection.

## Events

| Name   | Payload          | Description                          |
| ------ | ---------------- | ------------------------------------ |
| change | number\|number[] | Emitted when slider value changes    |
| ...    | SliderRootEmits  | All events from `reka-ui` SliderRoot |

## Usage Example

```vue
<template>
  <UiSlider v-model="value" :min="0" :max="100" :step="1" class="w-64" />
</template>

<script setup lang="ts">
import { ref } from 'vue'
const value = ref(50)
</script>
```
