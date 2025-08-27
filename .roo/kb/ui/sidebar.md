# UiSidebar

Concise technical reference for the ShadCN Sidebar component and its subcomponents.

## Props

| Name        | Type                                       | Default     | Description                        |
| ----------- | ------------------------------------------ | ----------- | ---------------------------------- |
| side        | 'left' &#124; 'right'                      | 'left'      | Sidebar position on screen         |
| variant     | 'sidebar' &#124; 'floating' &#124; 'inset' | 'sidebar'   | Visual style variant               |
| collapsible | 'offcanvas' &#124; 'icon' &#124; 'none'    | 'offcanvas' | Collapsible behavior               |
| class       | string                                     | —           | Tailwind override for root element |

## Subcomponents

- **UiSidebarContent**: Main content area of the sidebar.
- **UiSidebarFooter**: Footer section for actions or info.
- **UiSidebarGroup**: Logical grouping of sidebar items.
- **UiSidebarGroupAction**: Action button for a group.
- **UiSidebarGroupContent**: Content container for a group.
- **UiSidebarGroupLabel**: Label for a group.
- **UiSidebarHeader**: Header section for branding or controls.
- **UiSidebarInput**: Input field for search/filter.
- **UiSidebarInset**: Inset container for nested content.
- **UiSidebarMenu**: Container for menu items.
- **UiSidebarMenuAction**: Action button for menu item.
- **UiSidebarMenuBadge**: Badge for menu item.
- **UiSidebarMenuButton**: Button for menu navigation.
- **UiSidebarMenuButtonChild**: Child button for nested menu.
- **UiSidebarMenuItem**: Individual menu item.
- **UiSidebarMenuSkeleton**: Skeleton loader for menu.
- **UiSidebarMenuSub**: Submenu container.
- **UiSidebarMenuSubButton**: Button for submenu navigation.
- **UiSidebarMenuSubItem**: Item within submenu.
- **UiSidebarProvider**: Provides sidebar context.
- **UiSidebarRail**: Sidebar rail for icons or compact view.
- **UiSidebarSeparator**: Visual separator.
- **UiSidebarTrigger**: Button to toggle sidebar.

## Events

| Name | Payload | Description                                                   |
| ---- | ------- | ------------------------------------------------------------- |
| ...  | —       | All events delegated from subcomponents and context providers |

## Usage Example

```vue
<template>
  <UiSidebar side="left" variant="sidebar" collapsible="offcanvas">
    <UiSidebarHeader>
      <!-- Branding or controls -->
    </UiSidebarHeader>
    <UiSidebarContent>
      <UiSidebarMenu>
        <UiSidebarMenuItem>Dashboard</UiSidebarMenuItem>
        <UiSidebarMenuItem>Settings</UiSidebarMenuItem>
      </UiSidebarMenu>
    </UiSidebarContent>
    <UiSidebarFooter>
      <!-- Footer actions -->
    </UiSidebarFooter>
  </UiSidebar>
</template>
```
