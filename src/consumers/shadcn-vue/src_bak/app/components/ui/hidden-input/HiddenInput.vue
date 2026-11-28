<script setup lang="ts">
const props = defineProps<{
  name: string
  value: string | number | boolean
}>()
</script>

<template>
  <input type="hidden" :name="props.name" :value="props.value" />
</template>
