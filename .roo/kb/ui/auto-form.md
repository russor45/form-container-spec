# UiAutoForm

Concise technical reference for the ShadCN AutoForm component and its subcomponents.

## Props

| Name         | Type                 | Default | Description                                  |
| ------------ | -------------------- | ------- | -------------------------------------------- |
| schema       | ZodObjectOrWrapped   | —       | Zod schema for form fields and validation    |
| form         | FormContext<object>  | —       | Optional vee-validate form context           |
| fieldConfig  | Config<object>       | —       | Field configuration for custom field options |
| dependencies | Dependency<object>[] | —       | Array of field dependencies                  |

## Subcomponents

- **AutoFormField**: Renders individual form fields based on schema.

## Events

| Name   | Payload | Description                 |
| ------ | ------- | --------------------------- |
| submit | object  | Emits form values on submit |

## Usage Example

```vue
<template>
  <UiAutoForm :schema="mySchema" @submit="onSubmit" />
</template>

<script setup lang="ts">
import { z } from 'zod'
const mySchema = z.object({
  name: z.string(),
  age: z.number().optional(),
})
function onSubmit(values: { name: string; age?: number }) {
  // handle form submission
}
</script>
```
