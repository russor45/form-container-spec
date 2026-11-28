# BaseIndicator

## Prop

| Name      | Type                              | Description                                                                 |
|-----------|-----------------------------------|-----------------------------------------------------------------------------|
| color     | string                            | Tailwind color class for indicator background.                              |
| size      | 'xs' \| 'sm' \| 'md' \| 'lg'      | Indicator size. Maps to Tailwind width/height.                              |
| count     | number \| string                  | Number or string to display inside the indicator.                           |
| position  | string                            | Position of the indicator (e.g., 'top-end', 'top-start', 'bottom-end', etc.)|
| bordered  | boolean                           | Adds a border around the indicator.                                         |
| variant   | 'secondary' \| 'default' \| 'destructive' \| 'outline' | Semantic style variant. Defaults to 'secondary' if count is set, else 'default'. |
| class     | string                            | Tailwind-compatible class override for custom styling.                      |

## Subcomponents

None.

## Events

None.

## Usage Example

```vue
<BaseIndicator
  :count="5"
  size="sm"
  color="bg-green-500"
  position="top-end"
  bordered
  variant="secondary"
  class="absolute"
/>