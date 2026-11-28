# BasePhoneInput

## Prop

This component does not expose custom props directly. It internally manages the phone value using a local ref and passes configuration to `BaseInputMask`.

| Prop         | Type     | Description                                   |
| ------------ | -------- | --------------------------------------------- |
| (none)       |          |                                               |

## Subcomponents

None.

## Events

This component does not emit custom events. The phone value is managed internally via `v-model` on `BaseInputMask`.

## Usage Example

```vue
<BasePhoneInput />
```

Renders a labeled phone number input field with input masking for US phone format.