# UiRangeCalendar

Concise technical reference for the ShadCN RangeCalendar component and its subcomponents.

## Props

| Name  | Type                   | Default | Description                                |
| ----- | ---------------------- | ------- | ------------------------------------------ |
| class | string                 | —       | Tailwind override for root element         |
| ...   | RangeCalendarRootProps | —       | All props from `reka-ui` RangeCalendarRoot |

## Subcomponents

- **UiRangeCalendarHeader**: Displays navigation controls and heading.
- **UiRangeCalendarPrevButton**: Button to go to previous month.
- **UiRangeCalendarHeading**: Displays current month/year.
- **UiRangeCalendarNextButton**: Button to go to next month.
- **UiRangeCalendarGrid**: Container for month grid.
- **UiRangeCalendarGridHead**: Table head for week days.
- **UiRangeCalendarGridRow**: Row for week days or dates.
- **UiRangeCalendarHeadCell**: Cell for week day name.
- **UiRangeCalendarGridBody**: Table body for dates.
- **UiRangeCalendarCell**: Cell for a specific date.
- **UiRangeCalendarCellTrigger**: Button to select a date.

## Events

| Name | Payload                | Description                                 |
| ---- | ---------------------- | ------------------------------------------- |
| ...  | RangeCalendarRootEmits | All events from `reka-ui` RangeCalendarRoot |

## Usage Example

```vue
<template>
  <UiRangeCalendar v-model="range" />
</template>

<script setup lang="ts">
import { ref } from 'vue'
const range = ref({ start: null, end: null })
</script>
```
