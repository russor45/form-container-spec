# BaseFilterBar

## Prop

| Name    | Type    | Description                                                                 |
| ------- | ------- | --------------------------------------------------------------------------- |
| filters | Array   | List of filter objects. Each filter:                                        |
|         |         | - `key`: string, unique identifier                                          |
|         |         | - `label`: string, label for the filter                                     |
|         |         | - `type`: 'text' \| 'checkbox', filter input type                           |
|         |         | - `value` (optional): string \| boolean, initial value                      |

## Subcomponents

None.

## Events

| Name   | Payload                              | Description                                 |
| ------ | ------------------------------------ | ------------------------------------------- |
| apply  | Record<string, string \| boolean>    | Emitted when "Apply" is clicked, returns all filter values. |
| clear  | none                                 | Emitted when "Clear" is clicked, resets all filters.        |

## Usage Example

```vue
<BaseFilterBar
  :filters="[
    { key: 'search', label: 'Search', type: 'text', value: '' },
    { key: 'active', label: 'Active', type: 'checkbox', value: true }
  ]"
  @apply="onApply"
  @clear="onClear"
/>