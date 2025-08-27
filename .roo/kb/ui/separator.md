# UiSeparator

Concise technical reference for the ShadCN Separator component.

## Props

| Name        | Type           | Default      | Description                                                     |
| ----------- | -------------- | ------------ | --------------------------------------------------------------- |
| orientation | string         | "horizontal" | Separator direction ("horizontal" or "vertical")                |
| decorative  | boolean        | true         | If true, separator is for visual decoration only (no ARIA role) |
| class       | string         | —            | Tailwind override for root element                              |
| ...         | SeparatorProps | —            | All props from `reka-ui` Separator                              |

## Subcomponents

None.

## Events

None.

## Usage Example

```vue
<template>
  <UiSeparator class="my-4" />
  <UiSeparator orientation="vertical" class="mx-4 h-8" />
</template>
```
