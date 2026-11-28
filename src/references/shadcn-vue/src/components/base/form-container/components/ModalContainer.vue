<template>
  <!-- ARIA and focus management are delegated to ShadCN Dialog. See .roo/kb/ui/dialog.md for details. -->
  <Dialog
    :open="open"
    @update:open="onOpenChange"
    :modal="true"
  >
    <DialogContent
      :class="mergedClass"
      @interact-outside="onInteractOutside"
      @escape-key-down="onEscapeKeyDown"
    >
      <DialogHeader v-if="$slots.header">
        <slot name="header" />
      </DialogHeader>

      <Form v-if="!props.lazy || shouldRenderContent" @submit="onSubmit">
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

        <DialogFooter v-if="$slots.footer" role="contentinfo">
          <slot name="footer" />
        </DialogFooter>
      </Form>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { cn } from '../../../../utils'

interface ModalContainerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (event: Event) => void
  onInteractOutside?: (event: Event) => void
  onEscapeKeyDown?: (event: KeyboardEvent) => void
  class?: string
  lazy?: boolean
}

const props = defineProps<ModalContainerProps>()

import { ref, watch, nextTick } from 'vue'
const shouldRenderContent = ref(!props.lazy ? true : props.open)

watch(() => props.open, (newOpen) => {
  if (props.lazy) {
    if (newOpen) {
      shouldRenderContent.value = true
    } else {
      shouldRenderContent.value = false
    }
  }
})

const mergedClass = computed(() => {
  return cn('form-container', props.class)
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