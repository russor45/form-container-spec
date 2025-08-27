<template>
  <div>
    <div v-if="$slots.header" class="mb-6">
      <slot name="header" />
    </div>

    <Form
      v-if="!props.lazy || shouldRenderContent"
      @submit="onSubmit"
      :class="mergedClass"
      role="form"
      aria-label="Inline Form Container"
      tabindex="-1"
      ref="inlineForm"
    >


      <div class="space-y-4">
        <slot name="body" />
        <div
          v-if="$slots.notifications"
          aria-live="polite"
          role="status"
          ref="notificationsRef"
          tabindex="-1"
        >
          <slot name="notifications" />
        </div>
      </div>

      <div v-if="$slots.footer" class="mt-6" role="contentinfo">
        <slot name="footer" />
      </div>
    </Form>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch, onMounted, nextTick } from 'vue'
import { cn } from '../../../../utils'

interface InlineContainerProps {
  onSubmit: (event: Event) => void
  class?: string
  lazy?: boolean
}

const props = defineProps<InlineContainerProps>()

const inlineForm = ref<HTMLFormElement | null>(null)

const shouldRenderContent = ref(!props.lazy ? true : props.lazy === undefined ? true : false)

watch(() => props.lazy, (newLazy) => {
  shouldRenderContent.value = !newLazy ? true : false
})

watch(() => props.lazy, (newLazy) => {
  if (!newLazy) {
    shouldRenderContent.value = true
  }
})

const mergedClass = computed(() => {
  return cn('form-container', props.class)
})

// Initial focus management for accessibility
onMounted(() => {
  nextTick(() => {
    if (inlineForm.value) {
      inlineForm.value.focus()
    }
  })
})
// Accessibility: Focus notifications slot when content updates
const notificationsRef = ref<HTMLElement | null>(null)

watch(
  () => notificationsRef.value?.textContent,
  (newContent, oldContent) => {
    if (
      notificationsRef.value &&
      newContent &&
      newContent.trim().length > 0 &&
      newContent !== oldContent
    ) {
      nextTick(() => {
        notificationsRef.value?.focus()
      })
    }
  }
)
</script>