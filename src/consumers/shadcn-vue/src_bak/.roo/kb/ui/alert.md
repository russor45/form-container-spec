# UiAlert

Concise technical reference for the ShadCN Alert component and its subcomponents.

## Props

| Name    | Type   | Default | Description                        |
| ------- | ------ | ------- | ---------------------------------- |
| class   | string | —       | Tailwind override for root element |
| variant | string | —       | Visual style variant               |

## Subcomponents

- **UiAlertTitle**: Title text for the alert.
- **UiAlertDescription**: Description or body text.

## Events

None.

## Usage Example

```vue
<template>
  <UiAlert variant="default">
    <UiAlertTitle>Alert Title</UiAlertTitle>
    <UiAlertDescription> This is an alert message. </UiAlertDescription>
  </UiAlert>
</template>
```
