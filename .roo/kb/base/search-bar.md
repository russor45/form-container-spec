# BaseSearchBar

## Prop

| Name             | Type     | Description                                                                 |
|------------------|----------|-----------------------------------------------------------------------------|
| `modelValue`     | string   | The current value of the search input.                                      |
| `placeholder`    | string   | Placeholder text for the input field.                                       |
| `inputId`        | string   | Optional ID for the input element.                                          |
| `inputProps`     | object   | Additional props for the input (excluding modelValue, id, placeholder, etc).|
| `buttonAriaLabel`| string   | Accessible label for the submit button.                                     |

## Subcomponents

None.

## Events

| Name                | Description                                                      |
|---------------------|------------------------------------------------------------------|
| `update:modelValue` | Emitted when the input value changes.                            |
| `submit`            | Emitted when the form is submitted, passing the current value.   |

## Usage Example

```vue
<BaseSearchBar
  v-model="search"
  placeholder="Search users"
  inputId="user-search"
  :inputProps="{ type: 'search' }"
  buttonAriaLabel="Search"
  @submit="handleSearch"
/>