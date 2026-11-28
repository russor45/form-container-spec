# UiDialog

Concise technical reference for the ShadCN Dialog component and its subcomponents.

## Props

| Name        | Type            | Default | Description                         |
| ----------- | --------------- | ------- | ----------------------------------- |
| class       | string          | —       | Tailwind override for root element  |
| open        | boolean         | —       | Controls dialog open state          |
| defaultOpen | boolean         | false   | Initial open state                  |
| modal       | boolean         | true    | If true, dialog is modal            |
| ...         | DialogRootProps | —       | All props from `reka-ui` DialogRoot |

## Subcomponents

- **UiDialogTrigger**: Element that opens the dialog.
- **UiDialogContent**: Dialog content container.
- **UiDialogTitle**: Title text for the dialog.
- **UiDialogDescription**: Description or body text.
- **UiDialogFooter**: Footer area for actions.
- **UiDialogAction**: Button for confirming action.
- **UiDialogCancel**: Button for cancelling/closing.

## Events

| Name | Payload         | Description                          |
| ---- | --------------- | ------------------------------------ |
| ...  | DialogRootEmits | All events from `reka-ui` DialogRoot |

## Usage Example

```vue
<template>
  <UiDialog>
    <UiDialogTrigger>Open Dialog</UiDialogTrigger>
    <UiDialogContent>
      <UiDialogTitle>Dialog Title</UiDialogTitle>
      <UiDialogDescription> Dialog description goes here. </UiDialogDescription>
      <UiDialogFooter>
        <UiDialogCancel>Cancel</UiDialogCancel>
        <UiDialogAction>Confirm</UiDialogAction>
      </UiDialogFooter>
    </UiDialogContent>
  </UiDialog>
</template>
```
