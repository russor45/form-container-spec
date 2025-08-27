# UiAccordion

Concise technical reference for the ShadCN Accordion component and its subcomponents.

## Props

| Name  | Type               | Default | Description                            |
| ----- | ------------------ | ------- | -------------------------------------- |
| class | string             | —       | Tailwind override for root element     |
| ...   | AccordionRootProps | —       | All props from `reka-ui` AccordionRoot |

## Subcomponents

- **UiAccordionItem**: Represents a single collapsible item.
- **UiAccordionTrigger**: Button to toggle item open/closed.
- **UiAccordionContent**: Content area revealed when item is open.

## Events

| Name | Payload            | Description                             |
| ---- | ------------------ | --------------------------------------- |
| ...  | AccordionRootEmits | All events from `reka-ui` AccordionRoot |

## Usage Example

```vue
<template>
  <UiAccordion type="single" collapsible>
    <UiAccordionItem value="item-1">
      <UiAccordionTrigger>Section 1</UiAccordionTrigger>
      <UiAccordionContent> Content for section 1. </UiAccordionContent>
    </UiAccordionItem>
    <UiAccordionItem value="item-2">
      <UiAccordionTrigger>Section 2</UiAccordionTrigger>
      <UiAccordionContent> Content for section 2. </UiAccordionContent>
    </UiAccordionItem>
  </UiAccordion>
</template>
```
