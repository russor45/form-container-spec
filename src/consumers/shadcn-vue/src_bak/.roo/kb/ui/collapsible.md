# UiCollapsible

Concise technical reference for the ShadCN Collapsible component and its subcomponents.

## Props

| Name        | Type                 | Default | Description                              |
| ----------- | -------------------- | ------- | ---------------------------------------- |
| class       | string               | —       | Tailwind override for root element       |
| open        | boolean              | —       | Controls collapsible open state          |
| defaultOpen | boolean              | false   | Initial open state                       |
| disabled    | boolean              | false   | Disables the collapsible                 |
| ...         | CollapsibleRootProps | —       | All props from `reka-ui` CollapsibleRoot |

## Subcomponents

- **UiCollapsibleTrigger**: Button to toggle open/closed state.
- **UiCollapsibleContent**: Content area revealed when open.

## Events

| Name | Payload              | Description                               |
| ---- | -------------------- | ----------------------------------------- |
| ...  | CollapsibleRootEmits | All events from `reka-ui` CollapsibleRoot |

## Usage Example

```vue
<template>
  <UiCollapsible>
    <UiCollapsibleTrigger>Toggle</UiCollapsibleTrigger>
    <UiCollapsibleContent>
      Collapsible content goes here.
    </UiCollapsibleContent>
  </UiCollapsible>
</template>
```
