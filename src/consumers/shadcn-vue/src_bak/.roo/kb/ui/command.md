# UiCommand

Concise technical reference for the ShadCN Command component and its subcomponents.

## Props

| Name       | Type             | Default | Description                          |
| ---------- | ---------------- | ------- | ------------------------------------ |
| class      | string           | —       | Tailwind override for root element   |
| modelValue | string           | ''      | Current search/filter value          |
| ...        | ListboxRootProps | —       | All props from `reka-ui` ListboxRoot |

## Subcomponents

- **UiCommandDialog**: Dialog wrapper for command palette.
- **UiCommandInput**: Input field for search/filter.
- **UiCommandList**: Container for command items/groups.
- **UiCommandItem**: Represents a selectable command/action.
- **UiCommandGroup**: Groups related command items.
- **UiCommandEmpty**: Shown when no items match search.
- **UiCommandSeparator**: Visual separator between groups/items.
- **UiCommandShortcut**: Displays keyboard shortcut for item.

## Events

| Name | Payload          | Description                           |
| ---- | ---------------- | ------------------------------------- |
| ...  | ListboxRootEmits | All events from `reka-ui` ListboxRoot |

## Usage Example

```vue
<template>
  <UiCommand>
    <UiCommandInput placeholder="Type a command..." />
    <UiCommandList>
      <UiCommandGroup>
        <UiCommandItem>Profile</UiCommandItem>
        <UiCommandItem>Settings</UiCommandItem>
      </UiCommandGroup>
      <UiCommandEmpty>No results found.</UiCommandEmpty>
    </UiCommandList>
  </UiCommand>
</template>
```
