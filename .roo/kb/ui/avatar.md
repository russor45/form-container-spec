# UiAvatar

Concise technical reference for the ShadCN Avatar component and its subcomponents.

## Props

| Name  | Type   | Default | Description                        |
| ----- | ------ | ------- | ---------------------------------- |
| src   | string | —       | Image source URL                   |
| alt   | string | —       | Alternate text for image           |
| class | string | —       | Tailwind override for root element |

## Subcomponents

- **UiAvatarImage**: Renders the avatar image.
- **UiAvatarFallback**: Displays fallback content if image fails to load.

## Events

None.

## Usage Example

```vue
<template>
  <UiAvatar src="/avatars/user.png" alt="User avatar">
    <UiAvatarFallback>AB</UiAvatarFallback>
  </UiAvatar>
</template>
```
