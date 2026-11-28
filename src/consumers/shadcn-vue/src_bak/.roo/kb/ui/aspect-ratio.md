# UiAspectRatio

Concise technical reference for the ShadCN AspectRatio component.

## Props

| Name  | Type   | Default | Description                        |
| ----- | ------ | ------- | ---------------------------------- |
| ratio | number | 16/9    | Aspect ratio (width / height)      |
| class | string | —       | Tailwind override for root element |

## Subcomponents

None.

## Events

None.

## Usage Example

```vue
<template>
  <UiAspectRatio :ratio="16 / 9" class="bg-gray-100">
    <img src="..." alt="Preview" class="h-full w-full object-cover" />
  </UiAspectRatio>
</template>
```
