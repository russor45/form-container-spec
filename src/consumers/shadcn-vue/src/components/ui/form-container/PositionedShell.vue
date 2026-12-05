<template>
  <DialogRoot :open="open">
    <DialogIds>
      <DialogPortal>
        <DialogOverlay data-fc-overlay :class="overlayClasses" />
        <!-- Every dismissal is cancelled: only the consumer changes `open` (§8, Control Model). -->
        <DialogContent
          ref="content" v-bind="$attrs" :class="classes"
          :data-fc-position="position"
          aria-modal="true" :aria-labelledby="context.titleId" :aria-describedby="describedBy"
          @open-auto-focus="onOpenAutoFocus" @escape-key-down="onEscape"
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
import { computed, useTemplateRef, type HTMLAttributes } from 'vue'
import { cn } from '@/lib/utils'
import { useFormContainerContext, useInternals } from './context.js'
import type { Position } from './types.js'
import { escapeIsCloseRequest } from './escape.js'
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
  /** The focus trap is active and has paused any trap below it: initial focus may move now. */
  focusReady: []
}>()

defineSlots<{ default?: () => unknown }>()

const context = useFormContainerContext()
const internals = useInternals()
const classes = computed(() => cn(positionVariants({ position: props.position }), props.class))
// Explicitly `undefined` without a description, which also silences reka's warning.
const describedBy = computed(() => (internals.hasDescription ? context.descriptionId : undefined))

const content = useTemplateRef<InstanceType<typeof DialogContent>>('content')

// reka listens on `window`, after the content has had the event, and dismisses only what is not
// prevented. An event the content stopped never arrives.
function onEscape(event: DialogContentEmits['escapeKeyDown'][0]): void {
  const contentPrevented = event.defaultPrevented
  if (escapeIsCloseRequest(event, content.value!.$el as Element, contentPrevented)) {
    event.preventDefault()
    emit('closeRequest', 'escape')
  } else if (event.repeat || event.isComposing) {
    event.preventDefault()
  }
  // Otherwise an inner popover or dialog may still close itself. `DialogRoot` is controlled, so
  // reka's own dismissal has no effect here.
}

// reka fires this once the trap has joined its stack of focus scopes, which pauses the trap of a
// menu or popover still open beneath. Focus moved earlier would be pulled back by that trap, and
// two active traps pull focus back and forth without end. The container chooses the target itself.
function onOpenAutoFocus(event: Event): void {
  event.preventDefault()
  emit('focusReady')
}

function onPointerDownOutside(event: DialogContentEmits['pointerDownOutside'][0]): void {
  event.preventDefault()
  const { button, ctrlKey } = event.detail.originalEvent
  // A context-menu click is not an intent to close.
  if (button === 0 && !ctrlKey && props.closeOnInteractOutside) emit('closeRequest', 'outside')
}
</script>
