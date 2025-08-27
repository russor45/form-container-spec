# UiSelect

Concise technical reference for the ShadCN Select component and its subcomponents.

## Props

| Name         | Type             | Default  | Description                                  |
| ------------ | ---------------- | -------- | -------------------------------------------- |
| class        | string           | —        | Tailwind override for root element           |
| modelValue   | string \| number | —        | Selected value (v-model)                     |
| defaultValue | string \| number | —        | Initial value                                |
| disabled     | boolean          | false    | Disables the select                          |
| position     | string           | 'popper' | Content position: 'popper' or 'item-aligned' |
| ...          | SelectRootProps  | —        | All props from `reka-ui` SelectRoot          |

## Subcomponents

- **UiSelectTrigger**: Button to open the select dropdown.
- **UiSelectContent**: Dropdown container for options.
- **UiSelectGroup**: Logical grouping of select items.
- **UiSelectItem**: Represents a selectable option.
- **UiSelectItemText**: Text label for an option.
- **UiSelectLabel**: Label for a group of options.
- **UiSelectScrollDownButton**: Button to scroll down in the dropdown.

## Events

| Name              | Payload          | Description                          |
| ----------------- | ---------------- | ------------------------------------ |
| update:modelValue | string \| number | Emitted when selected value changes  |
| ...               | SelectRootEmits  | All events from `reka-ui` SelectRoot |

## Usage Example

```vue
<template>
  <UiSelect v-model="selected" class="w-48">
    <UiSelectTrigger>Select an option</UiSelectTrigger>
    <UiSelectContent>
      <UiSelectGroup>
        <UiSelectLabel>Fruits</UiSelectLabel>
        <UiSelectItem value="apple">
          <UiSelectItemText>Apple</UiSelectItemText>
        </UiSelectItem>
        <UiSelectItem value="banana">
          <UiSelectItemText>Banana</UiSelectItemText>
        </UiSelectItem>
      </UiSelectGroup>
    </UiSelectContent>
  </UiSelect>
</template>

<script setup lang="ts">
import { ref } from 'vue'
const selected = ref('')
</script>
```
