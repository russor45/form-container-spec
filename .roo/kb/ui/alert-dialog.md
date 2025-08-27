# UiAlertDialog

Concise technical reference for the ShadCN AlertDialog component and its subcomponents.

## Props

| Name        | Type            | Default | Description                         |
| ----------- | --------------- | ------- | ----------------------------------- |
| class       | string          | —       | Tailwind override for root element  |
| open        | boolean         | —       | Controls dialog open state          |
| defaultOpen | boolean         | false   | Initial open state                  |
| modal       | boolean         | true    | If true, dialog is modal            |
| ...         | DialogRootProps | —       | All props from `reka-ui` DialogRoot |

## Subcomponents

- **UiAlertDialogTrigger**: Element that opens the dialog.
- **UiAlertDialogContent**: Dialog content container.
- **UiAlertDialogTitle**: Title text for the dialog.
- **UiAlertDialogDescription**: Description or body text.
- **UiAlertDialogFooter**: Footer area for actions.
- **UiAlertDialogAction**: Button for confirming action.
- **UiAlertDialogCancel**: Button for cancelling/closing.

## Events

| Name | Payload         | Description                          |
| ---- | --------------- | ------------------------------------ |
| ...  | DialogRootEmits | All events from `reka-ui` DialogRoot |

## Usage Example

```vue
<template>
  <UiAlertDialog>
    <UiAlertDialogTrigger>Open Dialog</UiAlertDialogTrigger>
    <UiAlertDialogContent>
      <UiAlertDialogTitle>Are you sure?</UiAlertDialogTitle>
      <UiAlertDialogDescription>
        This action cannot be undone.
      </UiAlertDialogDescription>
      <UiAlertDialogFooter>
        <UiAlertDialogCancel>Cancel</UiAlertDialogCancel>
        <UiAlertDialogAction>Confirm</UiAlertDialogAction>
      </UiAlertDialogFooter>
    </UiAlertDialogContent>
  </UiAlertDialog>
</template>
```
