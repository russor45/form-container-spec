# UiBreadcrumb

Concise technical reference for the ShadCN Breadcrumb component and its subcomponents.

## Props

| Name  | Type   | Default | Description                        |
| ----- | ------ | ------- | ---------------------------------- |
| class | string | —       | Tailwind override for root element |

## Subcomponents

- **UiBreadcrumbList**: Container for breadcrumb items.
- **UiBreadcrumbItem**: Represents a single breadcrumb link or label.
- **UiBreadcrumbSeparator**: Separator between items (defaults to chevron).
- **UiBreadcrumbEllipsis**: Indicates truncated items.
- **UiBreadcrumbLink**: Navigable breadcrumb link.
- **UiBreadcrumbPage**: Marks the current page.

## Events

None.

## Usage Example

```vue
<template>
  <UiBreadcrumb>
    <UiBreadcrumbList>
      <UiBreadcrumbItem>
        <UiBreadcrumbLink to="/">Home</UiBreadcrumbLink>
      </UiBreadcrumbItem>
      <UiBreadcrumbSeparator />
      <UiBreadcrumbItem>
        <UiBreadcrumbLink to="/settings">Settings</UiBreadcrumbLink>
      </UiBreadcrumbItem>
      <UiBreadcrumbSeparator />
      <UiBreadcrumbItem>
        <UiBreadcrumbPage>Profile</UiBreadcrumbPage>
      </UiBreadcrumbItem>
    </UiBreadcrumbList>
  </UiBreadcrumb>
</template>
```
