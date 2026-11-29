<template>
  <main class="p-6">
    <FormContainer
      position="center" :open="false" title="Placeholder"
      :on-submit="() => {}"
    />
  </main>
</template>

<script setup lang="ts">
import { FormContainer } from '@/components/base/form-container'
</script>
