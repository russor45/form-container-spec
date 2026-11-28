# UiMenubar

Concise technical reference for the ShadCN Menubar component and its subcomponents.

## Props

| Name  | Type             | Default | Description                          |
| ----- | ---------------- | ------- | ------------------------------------ |
| class | string           | —       | Tailwind override for root element   |
| ...   | MenubarRootProps | —       | All props from `reka-ui` MenubarRoot |

## Subcomponents

- **UiMenubarMenu**: Represents a menu group.
- **UiMenubarTrigger**: Button to open a menu.
- **UiMenubarContent**: Container for menu items.
- **UiMenubarItem**: Selectable menu item.
- **UiMenubarSeparator**: Visual separator.
- **UiMenubarLabel**: Label for grouping items.
- **UiMenubarShortcut**: Displays keyboard shortcut.

## Events

| Name | Payload          | Description                           |
| ---- | ---------------- | ------------------------------------- |
| ...  | MenubarRootEmits | All events from `reka-ui` MenubarRoot |

## Usage Example

```vue
<template>
  <UiMenubar>
    <UiMenubarMenu>
      <UiMenubarTrigger>File</UiMenubarTrigger>
      <UiMenubarContent>
        <UiMenubarItem>New</UiMenubarItem>
        <UiMenubarItem>Open</UiMenubarItem>
        <UiMenubarSeparator />
        <UiMenubarItem>Exit</UiMenubarItem>
      </UiMenubarContent>
    </UiMenubarMenu>
  </UiMenubar>
</template>
```
