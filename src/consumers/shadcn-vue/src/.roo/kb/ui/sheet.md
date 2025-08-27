# UiSheet

Concise technical reference for the ShadCN Sheet component and its subcomponents.

## Props

| Name        | Type            | Default | Description                                   |
| ----------- | --------------- | ------- | --------------------------------------------- |
| class       | string          | —       | Tailwind override for root element            |
| open        | boolean         | —       | Controls sheet open state                     |
| defaultOpen | boolean         | false   | Initial open state                            |
| modal       | boolean         | true    | If true, sheet is modal                       |
| side        | string          | "right" | Sheet side ("left", "right", "top", "bottom") |
| ...         | DialogRootProps | —       | All props from `reka-ui` DialogRoot           |

## Subcomponents

- **UiSheetTrigger**: Element that opens the sheet.
- **UiSheetContent**: Container for sheet content and close button.
- **UiSheetHeader**: Optional header area for title or actions.
- **UiSheetFooter**: Optional footer for actions.
- **UiSheetTitle**: Title text for the sheet.
- **UiSheetDescription**: Description or body text.
- **UiSheetClose**: Button to close the sheet.

## Events

| Name | Payload         | Description                          |
| ---- | --------------- | ------------------------------------ |
| ...  | DialogRootEmits | All events from `reka-ui` DialogRoot |

## Usage Example

```vue
<template>
  <UiSheet>
    <UiSheetTrigger>Open Sheet</UiSheetTrigger>
    <UiSheetContent side="right">
      <UiSheetHeader>
        <UiSheetTitle>Sheet Title</UiSheetTitle>
        <UiSheetDescription> Sheet description goes here. </UiSheetDescription>
      </UiSheetHeader>
      <!-- Sheet main content -->
      <UiSheetFooter>
        <UiSheetClose>Close</UiSheetClose>
      </UiSheetFooter>
    </UiSheetContent>
  </UiSheet>
</template>
```
