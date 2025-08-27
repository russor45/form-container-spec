# UiChartArea

Concise technical reference for the ShadCN Area Chart component.

## Props

| Name          | Type                       | Default | Description                               |
| ------------- | -------------------------- | ------- | ----------------------------------------- |
| data          | object[]                   | —       | Source data array, each entry is a record |
| categories    | string[]                   | —       | Keys for legend and tooltip               |
| index         | string                     | —       | Key for X-axis mapping                    |
| colors        | string[]                   | —       | Custom colors for chart series            |
| margin        | Spacing                    | —       | Chart container margin                    |
| filterOpacity | number                     | 0.2     | Opacity for non-selected series           |
| xFormatter    | (tick, i, ticks) => string | —       | Format function for X-axis labels         |
| yFormatter    | (tick, i, ticks) => string | —       | Format function for Y-axis labels         |
| class         | string                     | —       | Tailwind override for root element        |

## Subcomponents

None.

## Events

None.

## Usage Example

```vue
<template>
  <UiChartArea
    :data="chartData"
    :categories="['sales', 'profit']"
    index="month"
    :colors="['#2563eb', '#10b981']"
    class="h-64 w-full"
  />
</template>

<script setup lang="ts">
const chartData = [
  { month: 'Jan', sales: 100, profit: 40 },
  { month: 'Feb', sales: 120, profit: 50 },
  { month: 'Mar', sales: 90, profit: 30 },
]
</script>
```
