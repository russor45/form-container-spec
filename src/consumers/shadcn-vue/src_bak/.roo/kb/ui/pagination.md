# UiPagination

Concise technical reference for the ShadCN Pagination component and its subcomponents.

## Props

| Name      | Type                | Default | Description                             |
| --------- | ------------------- | ------- | --------------------------------------- |
| page      | number              | 1       | Current active page                     |
| pageCount | number              | —       | Total number of pages                   |
| class     | string              | —       | Tailwind override for root element      |
| ...       | PaginationRootProps | —       | All props from `reka-ui` PaginationRoot |

## Subcomponents

- **UiPaginationItem**: Represents a single page or navigation button.
- **UiPaginationEllipsis**: Indicates skipped pages.
- **UiPaginationPrevious**: Button to go to previous page.
- **UiPaginationNext**: Button to go to next page.

## Events

| Name   | Payload             | Description                              |
| ------ | ------------------- | ---------------------------------------- |
| change | number              | Emitted when page changes                |
| ...    | PaginationRootEmits | All events from `reka-ui` PaginationRoot |

## Usage Example

```vue
<template>
  <UiPagination :page="currentPage" :pageCount="10" @change="onPageChange" />
</template>

<script setup lang="ts">
import { ref } from 'vue'
const currentPage = ref(1)
function onPageChange(page: number) {
  currentPage.value = page
}
</script>
```
