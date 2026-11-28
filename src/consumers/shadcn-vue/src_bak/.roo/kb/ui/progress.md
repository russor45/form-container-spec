# UiProgress

Concise technical reference for the ShadCN Progress component.

## Props

| Name       | Type              | Default | Description                           |
| ---------- | ----------------- | ------- | ------------------------------------- |
| modelValue | number            | 0       | Progress value (percentage, 0–100)    |
| class      | string            | —       | Tailwind override for root element    |
| ...        | ProgressRootProps | —       | All props from `reka-ui` ProgressRoot |

## Subcomponents

- **UiProgressIndicator**: Visual indicator for progress value.

## Events

| Name | Payload           | Description                            |
| ---- | ----------------- | -------------------------------------- |
| ...  | ProgressRootEmits | All events from `reka-ui` ProgressRoot |

## Usage Example

```vue
<template>
  <UiProgress :modelValue="60" class="bg-primary/20 h-2 w-full" />
</template>
```
