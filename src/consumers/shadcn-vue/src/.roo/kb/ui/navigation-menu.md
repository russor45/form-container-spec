# UiNavigationMenu

Concise technical reference for the ShadCN NavigationMenu component and its subcomponents.

## Props

| Name  | Type                    | Default | Description                                 |
| ----- | ----------------------- | ------- | ------------------------------------------- |
| class | string                  | —       | Tailwind override for root element          |
| ...   | NavigationMenuRootProps | —       | All props from `reka-ui` NavigationMenuRoot |

## Subcomponents

- **UiNavigationMenuList**: Container for navigation items.
- **UiNavigationMenuItem**: Represents a single navigation link or group.
- **UiNavigationMenuTrigger**: Button to open a submenu.
- **UiNavigationMenuContent**: Submenu content container.
- **UiNavigationMenuLink**: Navigable link item.
- **UiNavigationMenuIndicator**: Visual indicator for active item.
- **UiNavigationMenuViewport**: Container for submenu viewport.

## Events

| Name | Payload                 | Description                                  |
| ---- | ----------------------- | -------------------------------------------- |
| ...  | NavigationMenuRootEmits | All events from `reka-ui` NavigationMenuRoot |

## Usage Example

```vue
<template>
  <UiNavigationMenu>
    <UiNavigationMenuList>
      <UiNavigationMenuItem>
        <UiNavigationMenuTrigger>Products</UiNavigationMenuTrigger>
        <UiNavigationMenuContent>
          <UiNavigationMenuLink to="/products/a"
            >Product A</UiNavigationMenuLink
          >
          <UiNavigationMenuLink to="/products/b"
            >Product B</UiNavigationMenuLink
          >
        </UiNavigationMenuContent>
      </UiNavigationMenuItem>
      <UiNavigationMenuItem>
        <UiNavigationMenuLink to="/about">About</UiNavigationMenuLink>
      </UiNavigationMenuItem>
    </UiNavigationMenuList>
  </UiNavigationMenu>
</template>
```
