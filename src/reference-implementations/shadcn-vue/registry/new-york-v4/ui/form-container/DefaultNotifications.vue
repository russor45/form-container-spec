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
      v-if="retryable" type="button" variant="outline"
      size="sm" @click="context.retry"
    >
      {{ internals.labels.retry }}
    </Button>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Button } from '@/registry/new-york-v4/ui/button'
import { useFormContainerContext, useInternals } from './context.js'
import { resultMessages } from './fieldMessages.js'

const context = useFormContainerContext()
const internals = useInternals()
const messages = ref<string[]>([])

// Field labels are read from the DOM, so compute after rendering. This also inserts the text
// into a live region that already exists.
watch(
  [() => context.submitResult, internals.form],
  ([result, form]) => {
    messages.value = resultMessages(result, form, internals.labels.genericError)
  },
  { immediate: true, flush: 'post' },
)

// Only the user's activation submits again (§6).
const retryable = computed(() => context.submitResult?.status === 'error' && context.submitResult.retryable === true)
</script>
