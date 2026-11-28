# UiForm

Concise technical reference for the ShadCN Form component and its subcomponents.

## Props

| Name  | Type      | Default | Description                        |
| ----- | --------- | ------- | ---------------------------------- |
| class | string    | —       | Tailwind override for root element |
| ...   | FormProps | —       | All props from `reka-ui` FormRoot  |

## Subcomponents

- **UiFormField**: Renders a single form field.
- **UiFormLabel**: Label for a form field.
- **UiFormMessage**: Displays validation or helper messages.

## Events

| Name   | Payload | Description                 |
| ------ | ------- | --------------------------- |
| submit | object  | Emits form values on submit |

## Usage Example

```vue
<template>
  <UiForm @submit="onSubmit">
    <UiFormField name="email">
      <UiFormLabel>Email</UiFormLabel>
      <input type="email" name="email" />
      <UiFormMessage />
    </UiFormField>
    <button type="submit">Submit</button>
  </UiForm>
</template>

<script setup lang="ts">
function onSubmit(values: { email: string }) {
  // handle form submission
}
</script>
```
