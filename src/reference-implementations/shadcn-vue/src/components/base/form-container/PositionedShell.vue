<template>
  <DialogRoot :open="open">
    <DialogIds>
      <DialogPortal>
        <DialogOverlay data-fc-overlay :class="overlayClasses" />
        <!-- Every dismissal is cancelled: only the consumer changes `open` (§8, Control Model). -->
        <DialogContent
          v-bind="$attrs" :class="classes" :data-fc-position="position"
          aria-modal="true" :aria-labelledby="context.titleId" :aria-describedby="describedBy"
          @open-auto-focus.prevent @escape-key-down="onEscape"
          @pointer-down-outside="onPointerDownOutside" @focus-outside.prevent
          @close-auto-focus.prevent="emit('returnFocus')"
        >
          <slot />
          <SurfaceLifetime @change="emit('surfaceChange', $event)" />
        </DialogContent>
      </DialogPortal>
    </DialogIds>
  </DialogRoot>
</template>

<script setup lang="ts">
import { DialogContent, DialogOverlay, DialogPortal, DialogRoot, type DialogContentEmits } from 'reka-ui'
import { computed, type HTMLAttributes } from 'vue'
import { cn } from '@/lib/utils'
import { useFormContainerContext, useInternals } from './context.js'
import type { Position } from './types.js'
import DialogIds from './DialogIds.vue'
import { overlayClasses, positionVariants } from './positionVariants.js'
import SurfaceLifetime from './SurfaceLifetime.vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    open: boolean
    position: Exclude<Position, 'inline'>
    closeOnInteractOutside: boolean
    class?: HTMLAttributes['class']
  }>(),
  { class: undefined },
)

const emit = defineEmits<{
  closeRequest: [reason: 'escape' | 'outside']
  surfaceChange: [mounted: boolean]
  /** The surface is leaving the document: focus may be returned to the opener. */
  returnFocus: []
}>()

defineSlots<{ default?: () => unknown }>()

const context = useFormContainerContext()
const internals = useInternals()
const classes = computed(() => cn(positionVariants({ position: props.position }), props.class))
// Explicitly `undefined` without a description, which also silences reka's warning.
const describedBy = computed(() => (internals.hasDescription ? context.descriptionId : undefined))

function onEscape(event: DialogContentEmits['escapeKeyDown'][0]): void {
  event.preventDefault()
  // Escape while composing text cancels the composition, not the container.
  if (!event.isComposing) emit('closeRequest', 'escape')
}

function onPointerDownOutside(event: DialogContentEmits['pointerDownOutside'][0]): void {
  event.preventDefault()
  const { button, ctrlKey } = event.detail.originalEvent
  // A context-menu click is not an intent to close.
  if (button === 0 && !ctrlKey && props.closeOnInteractOutside) emit('closeRequest', 'outside')
}
</script>
