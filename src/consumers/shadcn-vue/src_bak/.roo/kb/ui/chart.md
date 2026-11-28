# UiChart

Concise technical reference for the ShadCN Chart component and its subcomponents.

## Props

| Name    | Type   | Default | Description                                 |
| ------- | ------ | ------- | ------------------------------------------- |
| type    | string | —       | Chart type ("area", "bar", "donut", "line") |
| data    | object | —       | Chart data object                           |
| options | object | —       | Chart configuration options                 |
| class   | string | —       | Tailwind override for root element          |

## Subcomponents

- **UiChartArea**: Renders an area chart.
- **UiChartBar**: Renders a bar chart.
- **UiChartDonut**: Renders a donut chart.
- **UiChartLine**: Renders a line chart.

## Events

None.

## Usage Example

```vue
<template>
  <UiChart
    type="bar"
    :data="chartData"
    :options="chartOptions"
    class="h-64 w-full"
  />
</template>

<script setup lang="ts">
const chartData = {
  labels: ['Jan', 'Feb', 'Mar'],
  datasets: [{ label: 'Sales', data: [10, 20, 30] }],
}
const chartOptions = { responsive: true }
</script>
```
