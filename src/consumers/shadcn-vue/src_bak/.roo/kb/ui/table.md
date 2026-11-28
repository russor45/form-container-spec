# UiTable

Concise technical reference for the ShadCN Table component and its subcomponents.

## Props

| Name  | Type   | Default | Description                        |
| ----- | ------ | ------- | ---------------------------------- |
| class | string | —       | Tailwind override for root element |

_All subcomponents accept a `class` prop for Tailwind overrides._

## Subcomponents

- **UiTable**: Root table container.
- **UiTableBody**: Renders `<tbody>`, applies last-row border removal.
- **UiTableCaption**: Renders `<caption>`, styled for muted text.
- **UiTableCell**: Renders `<td>`, applies padding and alignment.
- **UiTableHead**: Renders `<th>`, styled for header cells.
- **UiTableHeader**: Renders `<thead>`, container for header rows.
- **UiTableFooter**: Renders `<tfoot>`, container for footer rows.
- **UiTableEmpty**: Renders empty state for tables.

## Events

None.

## Usage Example

```vue
<template>
  <UiTable class="border">
    <UiTableCaption>Example Table</UiTableCaption>
    <UiTableHeader>
      <tr>
        <UiTableHead>Name</UiTableHead>
        <UiTableHead>Email</UiTableHead>
      </tr>
    </UiTableHeader>
    <UiTableBody>
      <tr>
        <UiTableCell>Alice</UiTableCell>
        <UiTableCell>alice@example.com</UiTableCell>
      </tr>
      <tr>
        <UiTableCell>Bob</UiTableCell>
        <UiTableCell>bob@example.com</UiTableCell>
      </tr>
    </UiTableBody>
    <UiTableFooter>
      <tr>
        <UiTableCell colspan="2">Total: 2 users</UiTableCell>
      </tr>
    </UiTableFooter>
  </UiTable>
</template>
```
