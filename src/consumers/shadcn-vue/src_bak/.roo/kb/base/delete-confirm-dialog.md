# DeleteConfirmDialog

## Props

| Name            | Type    | Description                                                                                 |
| --------------- | ------- | ------------------------------------------------------------------------------------------- |
| open            | boolean | Controls dialog visibility.                                                                 |
| itemDisplayName | string? | (Optional) Name to display for the item being deleted (used in title/description). If not provided, defaults to "item". |

## Subcomponents

Uses `ConfirmDialog` internally.

## Events

| Name        | Payload | Description                             |
| ----------- | ------- | --------------------------------------- |
| update:open | boolean | Emitted when dialog open state changes. |
| confirm     | none    | Emitted when confirm button is clicked. |
| cancel      | none    | Emitted when cancel button is clicked.  |

## Behavior

- Renders a destructive confirmation dialog for deleting an entity.
- Title and description are dynamically generated using `itemDisplayName`. If not provided, "item" is used.
- Displays a red `TrashIcon` in the dialog icon slot.
- All other dialog variants and labels are inherited from the base `ConfirmDialog`.

## Usage Example

```vue
<template>
  <!-- itemDisplayName is optional -->
  <DeleteConfirmDialog
    :open="showDelete"
    itemDisplayName="Document"
    @update:open="showDelete = $event"
    @confirm="handleDelete"
    @cancel="handleCancel"
  />
</template>
```
