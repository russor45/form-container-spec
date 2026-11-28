<template>
  <!-- Position-based container rendering -->
  <component
    :is="containerComponent"
    v-bind="containerProps"
    v-if="containerComponent !== 'SemanticForm'"
  >
    <!-- ShadCN primitives handle ARIA and modal logic internally -->
    <template #header>
      <slot name="header">
        <header
          role="heading"
          :aria-level="headerAriaLevel"
          id="form-container-header"
          class="mb-4"
        >
          Form
        </header>
      </slot>
    </template>
    <FormContainerContent>
      <slot name="content" />
    </FormContainerContent>
    <template #footer>
      <slot name="footer">
        <footer role="contentinfo" class="mt-4 flex gap-2">
          <UiButton
            type="submit"
            variant="default"
            size="md"
            :disabled="isSubmitting"
          >
            Save
          </UiButton>
          <UiButton
            type="button"
            variant="default"
            size="md"
            @click="handleCancel"
          >
            Cancel
          </UiButton>
        </footer>
      </slot>
    </template>
  </component>
  <!-- Fallback for inline: semantic form with ARIA -->
  <form
    v-else
    role="form"
    aria-labelledby="form-container-header"
    class="w-full"
  >
    <header
      role="heading"
      :aria-level="headerAriaLevel"
      id="form-container-header"
      class="mb-4"
    >
      Form
    </header>
    <FormContainerContent>
      <slot name="content" />
    </FormContainerContent>
    <footer role="contentinfo" class="mt-4 flex gap-2">
      <UiButton
        type="submit"
        variant="default"
        size="md"
        :disabled="isSubmitting"
      >
        Save
      </UiButton>
      <UiButton
        type="button"
        variant="default"
        size="md"
        @click="handleCancel"
      >
        Cancel
      </UiButton>
    </footer>
  </form>
    <!-- Header slot or default header -->
    <template #header>
      <slot name="header">
        <header
          role="heading"
          :aria-level="headerAriaLevel"
          id="form-container-header"
          class="mb-4"
        >
          Form
        </header>
      </slot>
    </template>

    <!-- Content region: always uses FormContainerContent -->
    <FormContainerContent>
      <slot name="content" />
    </FormContainerContent>

    <!-- Notifications slot -->
    <template #notifications>
      <slot name="notifications" />
    </template>

    <!-- Footer slot or default footer -->
    <template #footer>
      <slot name="footer">
        <footer role="contentinfo" class="mt-4 flex gap-2">
          <UiButton
            type="submit"
            variant="default"
            size="md"
            :disabled="isSubmitting"
          >
            Save
          </UiButton>
          <UiButton
            type="button"
            variant="default"
            size="md"
            @click="handleCancel"
          >
            Cancel
          </UiButton>
        </footer>
      </slot>
    </template>
  </component>
</template>

<script setup lang="ts">
import { computed, ref, watch, nextTick } from 'vue'
import { cn } from '@/lib/utils'
import FormContainerContent from './components/FormContainerContent.vue'
import { UiButton } from '@/components/ui/button'

import type { FormContainerProps } from './types/FormContainerProps.d.ts'

const props = withDefaults(defineProps<FormContainerProps>(), {
  closeOnSuccess: true,
  preventCloseWhenDirty: false,
  lazy: false,
  debounceMs: 300,
})

const headerAriaLevel = 2 // Default heading level, can be made a prop if needed

// State
const isSubmitting = ref(false)

/**
 * Position-based container selection.
 * Maps protocol positions to ShadCN Vue primitives.
 * Fallbacks to semantic HTML for 'inline'.
 * Throws error for invalid positions.
 */
const containerComponent = computed(() => {
  switch (props.position) {
    case 'center':
      // ShadCN Dialog
      return 'UiDialog'
    case 'left':
    case 'right':
      // ShadCN Sheet
      return 'UiSheet'
    case 'top':
    case 'bottom':
      // ShadCN Drawer
      return 'UiDrawer'
    case 'inline':
      // Fallback: semantic form
      return 'SemanticForm'
    default:
      throw new Error(`Invalid position: ${props.position}. Allowed: center, left, right, top, bottom, inline.`)
  }
})

const containerProps = computed(() => {
  // Map props to container primitives
  return {
    ...props,
    open: props.open,
    onOpenChange: props.onOpenChange,
    onSubmit: handleSubmit,
    class: props.class,
    lazy: props.lazy,
  }
})

// Cancel button handler
function handleCancel() {
  if (props.onOpenChange) {
    props.onOpenChange(false)
  }
}

// Submission handler
async function handleSubmit(data: Record<string, any>) {
  if (isSubmitting.value) return
  isSubmitting.value = true
  try {
    const result = await props.onSubmit(data)
    if (result?.status === 'success' && props.closeOnSuccess) {
      handleCancel()
    }
    // Handle error, blocked, pending as needed (see protocol)
  } finally {
    isSubmitting.value = false
  }
}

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

// Slot typing
defineSlots<{
  header?: () => any
  content: () => any
  footer?: () => any
  notifications?: () => any
}>()
</script>