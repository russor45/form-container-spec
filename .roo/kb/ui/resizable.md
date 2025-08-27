# UiResizable

Concise technical reference for the ShadCN Resizable component and its subcomponents.

## Props

### UiResizablePanelGroup

| Name      | Type               | Default                    | Description                            |
| --------- | ------------------ | -------------------------- | -------------------------------------- |
| class     | string             | —                          | Tailwind override for root element     |
| direction | string             | "horizontal" \| "vertical" | Layout direction of panels             |
| ...       | SplitterGroupProps | —                          | All props from `reka-ui` SplitterGroup |

### UiResizableHandle

| Name       | Type                      | Default | Description                                   |
| ---------- | ------------------------- | ------- | --------------------------------------------- |
| class      | string                    | —       | Tailwind override for handle element          |
| withHandle | boolean                   | false   | Show visual grip handle                       |
| ...        | SplitterResizeHandleProps | —       | All props from `reka-ui` SplitterResizeHandle |

### UiResizablePanel

| Name | Type               | Default | Description                            |
| ---- | ------------------ | ------- | -------------------------------------- |
| ...  | SplitterPanelProps | —       | All props from `reka-ui` SplitterPanel |

## Subcomponents

- **UiResizablePanelGroup**: Container for resizable panels.
- **UiResizablePanel**: Individual panel, resizable by user.
- **UiResizableHandle**: Divider/handle between panels, supports grip.

## Events

| Name | Payload                                       | Description                                                      |
| ---- | --------------------------------------------- | ---------------------------------------------------------------- |
| ...  | SplitterGroupEmits, SplitterResizeHandleEmits | All events from `reka-ui` SplitterGroup and SplitterResizeHandle |

## Usage Example

```vue
<template>
  <UiResizablePanelGroup direction="horizontal" class="h-64 w-full">
    <UiResizablePanel>
      <div class="p-4">Panel 1</div>
    </UiResizablePanel>
    <UiResizableHandle withHandle />
    <UiResizablePanel>
      <div class="p-4">Panel 2</div>
    </UiResizablePanel>
  </UiResizablePanelGroup>
</template>
```
