# BaseJumbotron

## Prop

| Name      | Type                        | Description                                                                                 |
|-----------|----------------------------|---------------------------------------------------------------------------------------------|
| buttons   | JumbotronButtonConfig[]     | Array of button configs. Each config controls label, href, variant, icon, slot, as, class.   |
| videoSrc  | string \| null              | Optional video URL to embed below the jumbotron content.                                    |

**JumbotronButtonConfig**:
- label: string — Button text.
- href: string (optional) — Link URL.
- variant: 'primary' \| 'secondary' (optional) — Button style.
- icon: string \| object (optional) — Lucide icon component or name.
- slot: string (optional) — Named slot for custom button content.
- as: string (optional) — Element type (e.g., 'a', 'button').
- class: string (optional) — Tailwind classes for button.

## Subcomponents

None.

## Events

- No custom events emitted.

## Usage Example

```vue
<BaseJumbotron
  :buttons="[
    { label: 'Get started', href: '/start', variant: 'primary', icon: 'RocketIcon' },
    { label: 'Learn more', href: '/about', variant: 'secondary' }
  ]"
  videoSrc="https://www.youtube.com/embed/example"
/>
```

<!--
Slots:
- title: Override the main heading.
- description: Override the description text.
- Custom button slot: Use `slot` property in button config to provide named slot content.
-->