#UiHiddenInput

## Props

- `name`: The name of the hidden input field.
- `value`: The value of the hidden input field.

## Subcomponents

None.

## Events

None.

## Usage Example

```vue
<template>
  <UiHiddenInput name="userId" :value="userId" />
</template>

<script setup lang="ts">
import { ref } from 'vue'
const userId = ref(123)
</script>
```
