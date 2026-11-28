# UiSonner

Concise technical reference for the ShadCN Sonner (toast notification) component.

## Props

| Name         | Type         | Default     | Description                                                                              |
| ------------ | ------------ | ----------- | ---------------------------------------------------------------------------------------- |
| class        | string       | —           | Tailwind override for root element                                                       |
| position     | string       | "top-right" | Position of the toast container ("top-right", "top-left", "bottom-right", "bottom-left") |
| expand       | boolean      | false       | If true, expands to full width                                                           |
| richColors   | boolean      | false       | Enables rich color variants                                                              |
| closeButton  | boolean      | true        | Shows a close button on each toast                                                       |
| toastOptions | object       | —           | Customizes toast appearance and behavior (see below for classes)                         |
| ...          | ToasterProps | —           | All props from `vue-sonner` ToasterProps                                                 |

### `toastOptions.classes` (customized in this implementation):

- `toast`: Styles for toast container
- `description`: Styles for toast description
- `actionButton`: Styles for action button
- `cancelButton`: Styles for cancel button

## Subcomponents

None.

## Events

| Name | Payload | Description                                    |
| ---- | ------- | ---------------------------------------------- |
| ...  | —       | All events delegated from `vue-sonner` Toaster |

## Usage Example

```vue
<template>
  <UiSonner
    position="top-right"
    :toast-options="{
      classes: {
        toast:
          'group toast group-[.toaster]:bg-background group-[.toaster]:text-foreground group-[.toaster]:border-border group-[.toaster]:shadow-lg',
        description: 'group-[.toast]:text-muted-foreground',
        actionButton:
          'group-[.toast]:bg-primary group-[.toast]:text-primary-foreground',
        cancelButton:
          'group-[.toast]:bg-muted group-[.toast]:text-muted-foreground',
      },
    }"
  />
</template>
```
