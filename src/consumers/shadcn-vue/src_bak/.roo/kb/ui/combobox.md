# UiCombobox

Concise technical reference for the ShadCN Combobox component and its subcomponents.

## Props

| Name        | Type              | Default | Description                           |
| ----------- | ----------------- | ------- | ------------------------------------- |
| class       | string            | —       | Tailwind override for root element    |
| modelValue  | string \| number  | —       | Selected value                        |
| options     | Array             | —       | List of selectable options            |
| disabled    | boolean           | false   | Disables the combobox                 |
| placeholder | string            | —       | Placeholder text                      |
| ...         | ComboboxRootProps | —       | All props from `reka-ui` ComboboxRoot |

## Subcomponents

- **UiComboboxInput**: Input field for search/filter.
- **UiComboboxList**: Container for option items.
- **UiComboboxOption**: Represents a selectable option.
- **UiComboboxTrigger**: Button to open the dropdown.
- **UiComboboxEmpty**: Shown when no options match.

## Events

| Name   | Payload           | Description                            |
| ------ | ----------------- | -------------------------------------- |
| change | string \| number  | Emitted when selected value changes    |
| ...    | ComboboxRootEmits | All events from `reka-ui` ComboboxRoot |

## Usage Example

```vue
<template>
  <UiCombobox
    v-model="selected"
    :options="['Apple', 'Banana', 'Cherry']"
    placeholder="Select fruit"
  />
</template>

<script setup lang="ts">
import { ref } from 'vue'
const selected = ref('')
</script>
```
