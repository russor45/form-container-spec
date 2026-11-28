# BaseDataTable

## Prop

### DataTable.vue

- **columns**: `ColumnDef<any, any>[]` — Table column definitions (TanStack Table format).
- **data**: `any[]` — Table row data.
- **showAddButton**: `boolean` — Show add button in toolbar (default: false).
- **addButtonTitle**: `string` — Add button label (default: "Add").
- **searchColumnId**: `string` — Column ID to use for search input.

### DataTableToolbar.vue

- **table**: `Table<any>` — Table instance.
- **searchColumnId**: `string` — Column ID for search input.
- **showAddButton**: `boolean` — Show add button (default: false).
- **addButtonTitle**: `string` — Add button label (default: "Add").
- **showClearButton**: `boolean` — Show clear button (default: true).
- **clearButtonTitle**: `string` — Clear button label (default: "Clear").

### DataTableColumnHeader.vue

- **column**: `Column<any, any>` — Table column instance.
- **title**: `string` — Column header label.

### DataTableViewOptions.vue

- **table**: `Table<any>` — Table instance.

### DataTableFacetedFilter.vue

- **column**: `Column<any, any>` — Table column instance (optional).
- **title**: `string` — Filter title (optional).
- **options**: `{ label: string; value: string; icon?: Component }[]` — Filter options.

### DataTablePagination.vue

- **table**: `Table<any>` — Table instance.

### DataTableRowActions.vue

- **actions**: `ActionMenuItem[]` — Row action menu items (see below).

#### ActionMenuItem

- **type**: `'action' | 'separator'`
- **label**: `string` — Action label (for type 'action').
- **icon**: `any` — Icon component (optional).
- **shortcut**: `string` — Keyboard shortcut (optional).
- **onClick**: `() => void` — Click handler (optional).
- **danger**: `boolean` — Marks action as dangerous (optional).

## Subcomponents

### DataTable.vue

- **add**: Emitted when add button is clicked in toolbar.

### DataTableToolbar.vue

- **add**: Emitted when add button is clicked.

### DataTableFacetedFilter.vue

- **select**: Internal event for filter selection (not emitted to parent).

### DataTableRowActions.vue

- **onClick**: Handler for action menu item click (passed via props).

## Events

## Usage Example

```vue
<BaseDataTable
  :columns="columns"
  :data="rows"
  showAddButton
  addButtonTitle="Add Row"
  searchColumnId="name"
  @add="handleAdd"
/>
```

- `columns` must use TanStack Table's `ColumnDef<T>[]` format.
- Toolbar provides search, add, and clear actions.
- Pagination, column visibility, faceted filters, and row actions are integrated via subcomponents.

---

## Row ID Handling Pattern

- **Each row object in `data` must include an `id` property.**
- Row actions (Edit, Delete, FormSheet, etc.) always receive the full row object, including `id`.
- The table does **not** render hidden inputs for `id`; consumers should access `row.id` directly.
- This pattern ensures reliable editing and identification of rows in downstream consumers.
- Example:

  ```ts
  // Row object example
  const row = { id: '123', name: 'Acme', ... }

  // Passing to FormSheet or action handler
  <FormSheet :model="row" />
  ```

- **Best Practice:** Always ensure your row data includes a unique `id` and pass the full row object to any consumer needing to edit or reference the row.

