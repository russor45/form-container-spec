# BaseInputMask

## Prop

| Name   | Type   | Description                                                                 |
|--------|--------|-----------------------------------------------------------------------------|
| mask   | string | Mask pattern for input (required). Uses [maska](https://beholdr.github.io/maska/) syntax. |
| label  | string | Optional label displayed above the input.                                   |
| class  | string | Optional Tailwind CSS class override for the input container.               |

## Subcomponents

None.

## Events

_No custom events are emitted by this component._

## Usage Example

```vue
<BaseInputMask
  mask="###-##-####"
  label="Social Security Number"
  class="mb-4"
  placeholder="___-__-____"
  required
/>