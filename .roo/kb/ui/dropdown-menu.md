# UiDropdownMenu

Concise technical reference for the ShadCN DropdownMenu component and its subcomponents.

## Props

| Name  | Type                  | Default | Description                               |
| ----- | --------------------- | ------- | ----------------------------------------- |
| class | string                | —       | Tailwind override for root element        |
| ...   | DropdownMenuRootProps | —       | All props from `reka-ui` DropdownMenuRoot |

## Subcomponents

- **UiDropdownMenuTrigger**: Element that opens the dropdown menu.
- **UiDropdownMenuContent**: Container for menu items.
- **UiDropdownMenuItem**: Represents a selectable menu item.
- **UiDropdownMenuCheckboxItem**: Checkbox option within the menu.
- **UiDropdownMenuRadioGroup**: Group for radio items.
- **UiDropdownMenuRadioItem**: Radio option within the group.
- **UiDropdownMenuLabel**: Label for grouping items.
- **UiDropdownMenuGroup**: Logical grouping of items.
- **UiDropdownMenuSeparator**: Visual separator between items.
- **UiDropdownMenuShortcut**: Displays keyboard shortcut for item.
- **UiDropdownMenuSub**: Submenu container.
- **UiDropdownMenuSubTrigger**: Opens a submenu.
- **UiDropdownMenuSubContent**: Content for submenu.

## Events

| Name | Payload               | Description                                |
| ---- | --------------------- | ------------------------------------------ |
| ...  | DropdownMenuRootEmits | All events from `reka-ui` DropdownMenuRoot |

## Usage Example

```vue
<template>
  <UiDropdownMenu>
    <UiDropdownMenuTrigger>
      <button>Open Menu</button>
    </UiDropdownMenuTrigger>
    <UiDropdownMenuContent>
      <UiDropdownMenuItem>Profile</UiDropdownMenuItem>
      <UiDropdownMenuItem>Settings</UiDropdownMenuItem>
      <UiDropdownMenuSeparator />
      <UiDropdownMenuItem>Logout</UiDropdownMenuItem>
    </UiDropdownMenuContent>
  </UiDropdownMenu>
</template>
```
