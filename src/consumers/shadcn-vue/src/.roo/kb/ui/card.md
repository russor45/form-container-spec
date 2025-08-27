# UiCard

Concise technical reference for the ShadCN Card component and its subcomponents.

## Props

| Name  | Type   | Default | Description                        |
| ----- | ------ | ------- | ---------------------------------- |
| class | string | —       | Tailwind override for root element |

## Subcomponents

- **UiCardHeader**: Optional header area for title or actions.
- **UiCardContent**: Main content area.
- **UiCardFooter**: Optional footer for actions or summary.

## Events

None.

## Usage Example

```vue
<template>
  <UiCard class="max-w-sm">
    <UiCardHeader>Card Title</UiCardHeader>
    <UiCardContent>Card content goes here.</UiCardContent>
    <UiCardFooter>
      <button class="btn">Action</button>
    </UiCardFooter>
  </UiCard>
</template>
```
