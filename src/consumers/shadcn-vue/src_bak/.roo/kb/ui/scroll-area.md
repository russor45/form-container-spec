# UiScrollArea

Concise technical reference for the ShadCN ScrollArea component and its subcomponents.

## Props

| Name  | Type                | Default | Description                             |
| ----- | ------------------- | ------- | --------------------------------------- |
| class | string              | —       | Tailwind override for root element      |
| ...   | ScrollAreaRootProps | —       | All props from `reka-ui` ScrollAreaRoot |

### UiScrollBar

| Name        | Type                     | Default    | Description                                        |
| ----------- | ------------------------ | ---------- | -------------------------------------------------- |
| orientation | string                   | 'vertical' | Scrollbar orientation ('vertical' or 'horizontal') |
| class       | string                   | —          | Tailwind override for scrollbar element            |
| ...         | ScrollAreaScrollbarProps | —          | All props from `reka-ui` ScrollAreaScrollbar       |

## Subcomponents

- **UiScrollBar**: Custom vertical or horizontal scrollbar.
- **UiScrollAreaCorner**: Corner area for intersecting scrollbars.

## Events

| Name | Payload                  | Description                                   |
| ---- | ------------------------ | --------------------------------------------- |
| ...  | ScrollAreaRootEmits      | All events from `reka-ui` ScrollAreaRoot      |
| ...  | ScrollAreaScrollbarEmits | All events from `reka-ui` ScrollAreaScrollbar |

## Usage Example

```vue
<template>
  <UiScrollArea class="h-64 w-96 rounded-lg border">
    <div class="p-4">
      <!-- Scrollable content here -->
      Lorem ipsum dolor sit amet, consectetur adipiscing elit. Pellentesque...
    </div>
  </UiScrollArea>
</template>
```
