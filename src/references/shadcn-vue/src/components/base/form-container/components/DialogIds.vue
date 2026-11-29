<template>
  <slot />
</template>

<script setup lang="ts">
import { injectDialogRootContext } from 'reka-ui'
import { useFormContainerContext } from '../composables/context.js'

// reka checks in development that an element with its own title id exists. Share ours,
// so the id it knows is the one on the title heading.
const dialog = injectDialogRootContext()
const context = useFormContainerContext()
dialog.titleId = context.titleId
dialog.descriptionId = context.descriptionId

defineSlots<{ default?: () => unknown }>()
</script>
