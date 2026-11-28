# UiCarousel

Concise technical reference for the ShadCN Carousel component and its subcomponents.

## Props

| Name        | Type              | Default      | Description                                     |
| ----------- | ----------------- | ------------ | ----------------------------------------------- |
| class       | string            | —            | Tailwind override for root element              |
| orientation | string            | "horizontal" | Carousel direction ("horizontal" or "vertical") |
| loop        | boolean           | false        | Enables looping navigation                      |
| ...         | CarouselRootProps | —            | All props from `reka-ui` CarouselRoot           |

## Subcomponents

- **UiCarouselContent**: Container for carousel items.
- **UiCarouselItem**: Represents a single slide/item.
- **UiCarouselNext**: Button to navigate to next item.
- **UiCarouselPrevious**: Button to navigate to previous item.

## Events

| Name | Payload           | Description                            |
| ---- | ----------------- | -------------------------------------- |
| ...  | CarouselRootEmits | All events from `reka-ui` CarouselRoot |

## Usage Example

```vue
<template>
  <UiCarousel loop>
    <UiCarouselContent>
      <UiCarouselItem>Slide 1</UiCarouselItem>
      <UiCarouselItem>Slide 2</UiCarouselItem>
      <UiCarouselItem>Slide 3</UiCarouselItem>
    </UiCarouselContent>
    <UiCarouselPrevious />
    <UiCarouselNext />
  </UiCarousel>
</template>
```
