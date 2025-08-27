# UiPopover

Concise technical reference for the ShadCN Popover component and its subcomponents.

## Props

| Name        | Type                                  | Default | Description                                    |
| ----------- | ------------------------------------- | ------- | ---------------------------------------------- |
| class       | string                                | —       | Tailwind override for root element             |
| open        | boolean                               | —       | Controls popover open state                    |
| defaultOpen | boolean                               | false   | Initial open state                             |
| modal       | boolean                               | true    | If true, popover is modal                      |
| align       | string                                | center  | Popover alignment: "start", "center", "end"    |
| side        | string                                | —       | Popover side: "top", "right", "bottom", "left" |
| sideOffset  | number                                | 4       | Offset from the trigger                        |
| ...         | PopoverRootProps, PopoverContentProps | —       | All props from `reka-ui` PopoverRoot/Content   |

## Subcomponents

- **UiPopoverTrigger**: Element that opens the popover.
- **UiPopoverContent**: Container for popover content.

## Events

| Name | Payload                               | Description                                   |
| ---- | ------------------------------------- | --------------------------------------------- |
| ...  | PopoverRootEmits, PopoverContentEmits | All events from `reka-ui` PopoverRoot/Content |

## Usage Example

```vue
<template>
  <UiPopover>
    <UiPopoverTrigger>
      <button>Open Popover</button>
    </UiPopoverTrigger>
    <UiPopoverContent> Popover content goes here. </UiPopoverContent>
  </UiPopover>
</template>
```
