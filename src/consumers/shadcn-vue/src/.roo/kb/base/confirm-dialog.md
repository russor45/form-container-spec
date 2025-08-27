# BaseConfirmDialog

## Props

| Name             | Type                                      | Description                                                                                   |
| ---------------- | ----------------------------------------- | --------------------------------------------------------------------------------------------- |
| open             | boolean                                   | Controls dialog visibility.                                                                   |
| title            | string                                    | Dialog title text.                                                                            |
| message          | string                                    | Dialog message text.                                                                          |
| confirmLabel     | string                                    | Label for the confirm button.                                                                 |
| cancelLabel      | string (default: "Cancel")                | Label for the cancel button.                                                                  |
| confirmVariant   | 'default' \| 'destructive' \| 'secondary' | Button style for confirm action (default: 'default').                                         |
| loading          | boolean (default: false)                  | Shows loading state on confirm button.                                                        |
| class            | string (default: '')                      | Tailwind override for dialog container.                                                       |
| messageIconType  | 'error' \| 'hand' \| 'stop' \| 'question' \| 'exclamation' \| 'warning' \| 'asterisk' \| 'information' | Optional. Shows a Lucide icon left of the message.                                            |
| messageIcon      | Vue component                             | Optional. Explicit icon component to show left of the message.                                |
| iconSize         | number (default: 20)                      | Size (px) for message icon.                                                                   |
| iconColor        | string (default: 'text-muted-foreground') | Tailwind color class for message icon.                                                        |

**Message Icon Precedence:**  
Message icon is rendered to the left of the message in the following order:
1. If slot `#messageIcon` is provided, it is rendered.
2. Else if `messageIcon` prop is provided, it is rendered.
3. Else if `messageIconType` is set, the mapped Lucide icon is rendered.
4. If none are provided, no icon is shown.

## Slots

| Name         | Description                                               |
| ------------ | --------------------------------------------------------- |
| icon         | Icon to show left of the title (unchanged).               |
| messageIcon  | Icon to show left of the message (takes precedence).      |
| footer       | Custom footer content (unchanged).                        |

## Accessibility

- Message icon is marked `aria-hidden="true"` and `focusable="false"`.
- Message text remains accessible via `aria-describedby`.
- All interactive elements retain keyboard navigation.

## Events

| Name        | Payload | Description                             |
| ----------- | ------- | --------------------------------------- |
| update:open | boolean | Emitted when dialog open state changes. |
| confirm     | none    | Emitted when confirm button is clicked. |
| cancel      | none    | Emitted when cancel button is clicked.  |

## Usage Example

```vue
<template>
  <BaseConfirmDialog
    :open="show"
    title="Delete Item"
    message="Are you sure you want to delete this item?"
    confirmLabel="Delete"
    cancelLabel="Cancel"
    confirmVariant="destructive"
    :loading="isLoading"
    messageIconType="warning"
    iconSize="24"
    iconColor="text-yellow-600"
    @update:open="show = $event"
    @confirm="handleConfirm"
    @cancel="handleCancel"
  >
    <template #icon>
      <TrashIcon class="text-red-500" />
    </template>
    <!-- Optionally override message icon via slot -->
    <!--
    <template #messageIcon>
      <CustomIcon class="text-blue-500" />
    </template>
    -->
  </BaseConfirmDialog>
</template>
```

## Notes

- If both `messageIconType` and `messageIcon` are provided, `messageIcon` takes precedence.
- To override icon styling, use the `iconColor` prop or Tailwind classes in the slot.
- All icon names for `messageIconType` map to Lucide icons:  
  - error: AlertOctagonIcon  
  - hand: HandIcon  
  - stop: OctagonIcon  
  - question: HelpCircleIcon  
  - exclamation/warning: AlertTriangleIcon  
  - asterisk: AsteriskIcon  
  - information: InfoIcon
