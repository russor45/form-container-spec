# UiCalendar

Concise technical reference for the ShadCN Calendar component and its subcomponents.

## Props

| Name     | Type              | Default | Description                           |
| -------- | ----------------- | ------- | ------------------------------------- |
| class    | string            | —       | Tailwind override for root element    |
| value    | Date              | —       | Selected date                         |
| onChange | (Date) => void    | —       | Callback when date changes            |
| ...      | CalendarRootProps | —       | All props from `reka-ui` CalendarRoot |

## Subcomponents

- **UiCalendarHeader**: Displays month/year and navigation controls.
- **UiCalendarGrid**: Renders the days of the month.
- **UiCalendarDay**: Represents a single day cell.

## Events

| Name   | Payload           | Description                            |
| ------ | ----------------- | -------------------------------------- |
| change | Date              | Emitted when date is changed           |
| ...    | CalendarRootEmits | All events from `reka-ui` CalendarRoot |

## Usage Example

```vue
<template>
  <UiCalendar v-model="selectedDate" />
</template>

<script setup lang="ts">
import { ref } from 'vue'
const selectedDate = ref(new Date())
</script>
```
