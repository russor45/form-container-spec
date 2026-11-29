<template>
  <div v-if="messages.length" class="flex flex-col items-start gap-2">
    <div role="alert" class="text-sm text-destructive">
      <ul>
        <li v-for="(message, index) in messages" :key="index">
          {{ message }}
        </li>
      </ul>
    </div>
    <Button
      v-if="retry" type="button" variant="outline"
      size="sm" @click="retry"
    >
      {{ internals.labels.retry }}
    </Button>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Button } from '../../../ui/button/index.js'
import { useFormContainerContext, useInternals } from '../composables/context.js'
import { resultMessages } from '../core/fieldMessages.js'

const context = useFormContainerContext()
const internals = useInternals()
const messages = ref<string[]>([])

// Field labels are read from the DOM, so compute after rendering. This also inserts the text
// into a live region that already exists.
watch(
  [() => context.submitResult, internals.form],
  ([result, form]) => {
    messages.value = resultMessages(result, form)
  },
  { immediate: true, flush: 'post' },
)

// `retry` is only ever called by the user's activation (§6).
const retry = computed(() => {
  const result = context.submitResult
  if (result?.status !== 'error' || !result.retry) return undefined
  return () => result.retry?.()
})
</script>
