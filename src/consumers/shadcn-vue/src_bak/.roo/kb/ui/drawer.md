# UiDrawer

Concise technical reference for the ShadCN Drawer component and its subcomponents.

## Props

| Name        | Type            | Default | Description                         |
| ----------- | --------------- | ------- | ----------------------------------- |
| class       | string          | —       | Tailwind override for root element  |
| open        | boolean         | —       | Controls drawer open state          |
| defaultOpen | boolean         | false   | Initial open state                  |
| side        | string          | "right" | Drawer side ("left", "right", etc.) |
| modal       | boolean         | true    | If true, drawer is modal            |
| ...         | DrawerRootProps | —       | All props from `reka-ui` DrawerRoot |

## Subcomponents

- **UiDrawerTrigger**: Element that opens the drawer.
- **UiDrawerContent**: Drawer content container.
- **UiDrawerTitle**: Title text for the drawer.
- **UiDrawerDescription**: Description or body text.
- **UiDrawerFooter**: Footer area for actions.
- **UiDrawerAction**: Button for confirming action.
- **UiDrawerCancel**: Button for cancelling/closing.

## Events

| Name | Payload         | Description                          |
| ---- | --------------- | ------------------------------------ |
| ...  | DrawerRootEmits | All events from `reka-ui` DrawerRoot |

## Usage Example

```vue
<template>
  <UiDrawer>
    <UiDrawerTrigger>Open Drawer</UiDrawerTrigger>
    <UiDrawerContent>
      <UiDrawerTitle>Drawer Title</UiDrawerTitle>
      <UiDrawerDescription> Drawer description goes here. </UiDrawerDescription>
      <UiDrawerFooter>
        <UiDrawerCancel>Cancel</UiDrawerCancel>
        <UiDrawerAction>Confirm</UiDrawerAction>
      </UiDrawerFooter>
    </UiDrawerContent>
  </UiDrawer>
</template>
```
