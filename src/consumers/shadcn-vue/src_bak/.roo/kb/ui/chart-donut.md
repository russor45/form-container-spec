# UiChartDonut

Concise technical reference for the ShadCN Donut Chart component.

## Props

| Name           | Type              | Default | Description                               |
| -------------- | ----------------- | ------- | ----------------------------------------- |
| data           | object[]          | —       | Source data array, each entry is a record |
| categories     | string[]          | —       | Keys for legend and tooltip               |
| index          | string            | —       | Key for value mapping                     |
| colors         | string[]          | —       | Custom colors for chart segments          |
| margin         | Spacing           | —       | Chart container margin                    |
| filterOpacity  | number            | 0.2     | Opacity for non-selected segments         |
| valueFormatter | (value) => string | —       | Format function for segment values        |
| class          | string            | —       | Tailwind override for root element        |

## Subcomponents

None.

## Events

None.

## Usage Example

```vue
<template>
  <UiChartDonut
    :data="donutData"
    :categories="['sales', 'profit']"
    index="month"
    :colors="['#2563eb', '#10b981']"
    class="h-64 w-full"
  />
</template>

<script setup lang="ts">
const donutData = [
  { month: 'Jan', sales: 100, profit: 40 },
  { month: 'Feb', sales: 120, profit: 50 },
  { month: 'Mar', sales: 90, profit: 30 },
]
</script>
```
