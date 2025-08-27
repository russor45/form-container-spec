# UiContextMenu

Concise technical reference for the ShadCN ContextMenu component and its subcomponents.

## Props

| Name  | Type                 | Default | Description                              |
| ----- | -------------------- | ------- | ---------------------------------------- |
| class | string               | —       | Tailwind override for root element       |
| ...   | ContextMenuRootProps | —       | All props from `reka-ui` ContextMenuRoot |

## Subcomponents

- **UiContextMenuTrigger**: Element that opens the context menu.
- **UiContextMenuContent**: Container for menu items.
- **UiContextMenuItem**: Represents a selectable menu item.
- **UiContextMenuCheckboxItem**: Checkbox option within the menu.
- **UiContextMenuRadioGroup**: Group for radio items.
- **UiContextMenuRadioItem**: Radio option within the group.
- **UiContextMenuLabel**: Label for grouping items.
- **UiContextMenuGroup**: Logical grouping of items.
- **UiContextMenuSeparator**: Visual separator between items.
- **UiContextMenuShortcut**: Displays keyboard shortcut for item.
- **UiContextMenuSub**: Submenu container.
- **UiContextMenuSubTrigger**: Opens a submenu.
- **UiContextMenuSubContent**: Content for submenu.

## Events

| Name | Payload              | Description                               |
| ---- | -------------------- | ----------------------------------------- |
| ...  | ContextMenuRootEmits | All events from `reka-ui` ContextMenuRoot |

## Usage Example

```vue
<template>
  <UiContextMenu>
    <UiContextMenuTrigger>
      <button>Right Click Me</button>
    </UiContextMenuTrigger>
    <UiContextMenuContent>
      <UiContextMenuItem>Copy</UiContextMenuItem>
      <UiContextMenuItem>Paste</UiContextMenuItem>
      <UiContextMenuSeparator />
      <UiContextMenuItem>Delete</UiContextMenuItem>
    </UiContextMenuContent>
  </UiContextMenu>
</template>
```
