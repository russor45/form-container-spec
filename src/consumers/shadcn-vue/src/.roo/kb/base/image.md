# BaseImage

## Prop

| Name             | Type                                   | Description                                                                                 |
|------------------|----------------------------------------|---------------------------------------------------------------------------------------------|
| src              | string                                 | Image source URL (required).                                                                |
| alt              | string                                 | Alternative text for accessibility. Warns if missing.                                       |
| width            | number \| string                       | Image width.                                                                                |
| height           | number \| string                       | Image height.                                                                               |
| sizes            | string                                 | Responsive image sizes.                                                                     |
| densities        | string \| number \| Array              | Image pixel densities.                                                                      |
| format           | string \| Array                        | Image format(s).                                                                            |
| quality          | number \| string                       | Image quality (default: 80).                                                                |
| fit              | string                                 | Object-fit style (default: 'cover').                                                        |
| provider         | string                                 | Image provider.                                                                             |
| preset           | string                                 | Provider preset.                                                                            |
| modifiers        | Record<string, unknown>                | Custom modifiers for provider.                                                              |
| preload          | boolean                                | Preload image (default: false).                                                             |
| loading          | 'lazy' \| 'eager' \| 'auto'            | Loading strategy (default: 'lazy').                                                         |
| nonce            | string                                 | CSP nonce.                                                                                  |
| placeholder      | boolean \| string \| number \| Array    | Placeholder image or value.                                                                 |
| placeholderClass | string                                 | CSS class for placeholder.                                                                  |
| custom           | boolean                                | Use custom rendering.                                                                       |
| class            | string                                 | Tailwind-compatible class override.                                                         |

## Subcomponents

None. This component wraps `NuxtImg` directly.

## Events

All events from `NuxtImg` are forwarded. No custom events are defined.

## Usage Example

```vue
<BaseImage
  src="/images/example.jpg"
  alt="Example image"
  width="400"
  height="300"
  class="rounded shadow"
/>