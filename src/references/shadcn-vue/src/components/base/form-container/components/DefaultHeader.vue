<template>
  <div class="flex items-start justify-between gap-4">
    <div class="flex flex-col gap-1">
      <FormContainerTitle />
      <FormContainerDescription v-if="internals.description">
        {{ internals.description }}
      </FormContainerDescription>
    </div>
    <Button
      v-if="internals.positioned" type="button" variant="ghost"
      size="icon" :aria-label="internals.labels.close" @click="close"
    >
      <X class="size-4" aria-hidden="true" />
    </Button>
  </div>
</template>

<script setup lang="ts">
import { X } from '@lucide/vue'
import { Button } from '../../../ui/button/index.js'
import { useFormContainerContext, useInternals } from '../composables/context.js'
import FormContainerDescription from './FormContainerDescription.vue'
import FormContainerTitle from './FormContainerTitle.vue'

const context = useFormContainerContext()
const internals = useInternals()
const close = (): void => context.requestClose('close-button')
</script>
