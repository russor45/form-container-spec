# UiHoverCard

Concise technical reference for the ShadCN HoverCard component and its subcomponents.

## Props

| Name        | Type               | Default | Description                            |
| ----------- | ------------------ | ------- | -------------------------------------- |
| class       | string             | —       | Tailwind override for root element     |
| open        | boolean            | —       | Controls card open state               |
| defaultOpen | boolean            | false   | Initial open state                     |
| ...         | HoverCardRootProps | —       | All props from `reka-ui` HoverCardRoot |

## Subcomponents

- **UiHoverCardTrigger**: Element that activates the hover card.
- **UiHoverCardContent**: Content displayed on hover.

## Events

| Name | Payload            | Description                             |
| ---- | ------------------ | --------------------------------------- |
| ...  | HoverCardRootEmits | All events from `reka-ui` HoverCardRoot |

## Usage Example

```vue
<template>
  <UiHoverCard>
    <UiHoverCardTrigger>
      <button>Hover me</button>
    </UiHoverCardTrigger>
    <UiHoverCardContent> Hover card content goes here. </UiHoverCardContent>
  </UiHoverCard>
</template>
```
