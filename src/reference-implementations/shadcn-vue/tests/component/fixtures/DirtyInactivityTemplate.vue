<template>
  <FormContainer
    position="center" :open="true" :on-submit="() => {}"
    :dirty-inactivity-ms="50" @dirty-inactivity="onInactive"
  >
    <label>Name <input name="name"></label>
  </FormContainer>
</template>

<script setup lang="ts">
import { FormContainer } from '../../../registry/new-york-v4/ui/form-container/index.js'

defineProps<{ onInactive: () => void }>()
</script>
