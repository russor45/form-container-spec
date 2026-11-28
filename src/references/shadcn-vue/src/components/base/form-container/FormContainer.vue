<template>
  <!-- Center Position - Dialog -->
  <UiDialog v-if="effectivePosition === 'center'" :open="open" @update:open="handleOpenChange" :class="mergedClass">
    <UiDialogContent>
      <template v-if="$slots.header">
        <UiDialogHeader>
          <slot name="header" />
        </UiDialogHeader>
      </template>
      <Form @submit="handleSubmit">
        <div>
          <slot name="body" />
          <div
            aria-live="polite"
            role="status"
            ref="notificationsRef"
            tabindex="-1"
          >
            <slot name="notifications" />
          </div>
        </div>
        <template v-if="$slots.footer">
          <UiDialogFooter>
            <slot name="footer" />
          </UiDialogFooter>
        </template>
      </Form>
    </UiDialogContent>
  </UiDialog>

  <!-- Left/Right Position - Sidebar -->
  <UiSidebar v-else-if="effectivePosition === 'left' || effectivePosition === 'right'" :side="effectivePosition" :class="mergedClass">
    <UiSidebarContent>
      <template v-if="$slots.header">
        <UiSidebarHeader>
          <slot name="header" />
        </UiSidebarHeader>
      </template>
      <Form @submit="handleSubmit">
        <div>
          <slot name="body" />
          <div
            aria-live="polite"
            role="status"
            ref="notificationsRef"
            tabindex="-1"
          >
            <slot name="notifications" />
          </div>
        </div>
        <template v-if="$slots.footer">
          <slot name="footer" />
        </template>
      </Form>
    </template>
  </SheetContainer>

  <!-- Top/Bottom Position - Drawer Container -->
  <DrawerContainer
    v-else-if="effectivePosition === 'top' || effectivePosition === 'bottom'"
    :open="open"
    :on-open-change="handleOpenChange"
    :on-submit="handleSubmit"
    :on-interact-outside="handleInteractOutside"
    :on-escape-key-down="handleEscapeKeyDown"
    :class="mergedClass"
    :lazy="lazy"
  >
    <template #default>
      <template v-if="$slots.header">
        <slot name="header" />
      </template>
      <Form @submit="handleSubmit">
        <div>
          <slot name="body" />
          <div
            aria-live="polite"
            role="status"
            ref="notificationsRef"
            tabindex="-1"
          >
            <slot name="notifications" />
          </div>
        </div>
        <template v-if="$slots.footer">
          <slot name="footer" />
        </template>
      </Form>
    </template>
  </DrawerContainer>

  <!-- Inline Position - Inline Container -->
  <InlineContainer
    v-else-if="effectivePosition === 'inline'"
    :on-submit="handleSubmit"
    :class="mergedClass"
    :lazy="lazy"
  >
    <template #default>
      <template v-if="$slots.header">
        <slot name="header" />
      </template>
      <Form @submit="handleSubmit">
        <div>
          <slot name="body" />
          <div
            aria-live="polite"
            role="status"
            ref="notificationsRef"
            tabindex="-1"
          >
            <slot name="notifications" />
          </div>
        </div>
        <template v-if="$slots.footer">
          <slot name="footer" />
        </template>
      </form>
    </template>
  </InlineContainer>
</template>

<script setup lang="ts">
import { computed, ref, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { cn } from '../../../utils'

// Types for Form Container Protocol
type Position = 'top' | 'bottom' | 'left' | 'right' | 'center' | 'inline'

type SubmitResult =
  | { status: 'success'; data?: any }
  | { status: 'error'; errors: ErrorDetails; retry?: () => void }
  | { status: 'blocked'; reason: string; allowOverride?: boolean }
  | { status: 'pending'; progress?: number }

interface ErrorDetails {
  fields?: Record<string, string>
  global?: string[]
}

export interface FormContainerProps {
  // Positioning (required)
  position: Position
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (data: Record<string, any>) => void | SubmitResult | Promise<SubmitResult>

  // Responsive positioning (optional)
  mobilePosition?: Position

  // Form behavior (optional)
  closeOnSuccess?: boolean
  preventCloseWhenDirty?: boolean

  // Event handlers (optional)
  onDirtyChange?: (isDirty: boolean) => void
  onCloseStart?: () => Promise<boolean> | boolean
  onCloseComplete?: () => void

  // Performance hints (optional)
  lazy?: boolean
  debounceMs?: number

  // Style override
  class?: string
}

export interface FormContainerSlots {
  header?: any
  body: any
  footer?: any
  notifications?: any
}

// Props definition with defaults
const props = withDefaults(defineProps<FormContainerProps>(), {
  closeOnSuccess: true,
  preventCloseWhenDirty: false,
  lazy: false,
  debounceMs: 300,
})

/**
 * Emits definition for FormContainer submission contract.
 * - update:open: container open state
 * - submitSuccess: fired on successful submission
 * - submitError: fired on submission error
 */
const emit = defineEmits<{
  'update:open': [value: boolean]
  'submitSuccess': [result: SubmitResult]
  'submitError': [error: ErrorDetails]
}>()

// State management
const isDirty = ref(false)
const isSubmitting = ref(false)
const initialFormData = ref<Record<string, any>>({})
const currentFormData = ref<Record<string, any>>({})
const debounceTimeout = ref<number | null>(null)
const notificationsRef = ref<HTMLElement | null>(null)

// Responsive position logic
const isMobile = ref(false)
const MOBILE_BREAKPOINT = 768

const updateScreenSize = () => {
  if (typeof window !== 'undefined') {
    isMobile.value = window.innerWidth < MOBILE_BREAKPOINT
  }
}

const defaultMobilePositions: Record<Position, Position> = {
  left: 'bottom',
  right: 'bottom', 
  center: 'center',
  top: 'bottom',
  bottom: 'bottom',
  inline: 'inline'
}

const effectivePosition = computed(() => {
  if (!isMobile.value) return props.position
  return props.mobilePosition || defaultMobilePositions[props.position]
})

// Class merging utility
const mergedClass = computed(() => {
  return cn('form-container', props.class)
})

// Form lifecycle management
const trackFormChanges = () => {
  const form = document.querySelector('form')
  if (!form) return

  const formData = new FormData(form)
  const data: Record<string, any> = {}
  
  formData.forEach((value, key) => {
    data[key] = value
  })

  currentFormData.value = data
  
  const isFormDirty = JSON.stringify(initialFormData.value) !== JSON.stringify(data)
  
  if (isFormDirty !== isDirty.value) {
    isDirty.value = isFormDirty
    
    // Debounced dirty change notification
    if (debounceTimeout.value !== null) {
      clearTimeout(debounceTimeout.value)
    }
    
    debounceTimeout.value = setTimeout(() => {
      props.onDirtyChange?.(isDirty.value)
    }, props.debounceMs)
  }
}

const captureInitialFormData = () => {
  nextTick(() => {
    const form = document.querySelector('form')
    if (!form) return

    const formData = new FormData(form)
    const data: Record<string, any> = {}
    
    formData.forEach((value, key) => {
      data[key] = value
    })

    initialFormData.value = data
    currentFormData.value = data
  })
}

// Event handlers
const handleOpenChange = async (newOpen: boolean) => {
  if (!newOpen) {
    // Attempting to close
    const canClose = await handleCloseStart()
    if (!canClose) return
  }

  emit('update:open', newOpen)
  props.onOpenChange(newOpen)

  if (!newOpen) {
    props.onCloseComplete?.()
  } else {
    captureInitialFormData()
  }
}

const handleCloseStart = async (): Promise<boolean> => {
  if (props.preventCloseWhenDirty && isDirty.value) {
    return false
  }

  if (props.onCloseStart) {
    try {
      const result = await props.onCloseStart()
      return result !== false
    } catch {
      return false
    }
  }

  return true
}

const handleInteractOutside = async (event: Event) => {
  const canClose = await handleCloseStart()
  if (!canClose) {
    event.preventDefault()
  }
}

const handleEscapeKeyDown = async (event: KeyboardEvent) => {
  const canClose = await handleCloseStart()
  if (!canClose) {
    event.preventDefault()
  }
}

const handleSubmit = async (event: Event) => {
  event.preventDefault();

  if (isSubmitting.value) return;

  isSubmitting.value = true;

  try {
    const form = event.target as HTMLFormElement;
    const formData = new FormData(form);
    const data: Record<string, any> = {};

    formData.forEach((value, key) => {
      data[key] = value;
    });

    let result: SubmitResult | undefined;
    try {
      result = await props.onSubmit(data);
    } catch (err: any) {
      // Submission threw, treat as error
      emit('submitError', { global: [err?.message || 'Unknown error'] });
      isSubmitting.value = false;
      return;
    }

    if (result) {
      switch (result.status) {
        case 'success':
          isDirty.value = false;
          emit('submitSuccess', result);
          if (props.closeOnSuccess) {
            handleOpenChange(false);
          }
          break;
        case 'error':
          emit('submitError', result.errors);
          break;
        case 'blocked':
          // Blocked: propagate error, keep open
          emit('submitError', { global: [result.reason] });
          break;
        case 'pending':
          // Pending: do not close, do not fire success/error
          break;
      }
    } else {
      // No result returned, treat as success
      isDirty.value = false;
      emit('submitSuccess', { status: 'success', data });
      if (props.closeOnSuccess) {
        handleOpenChange(false);
      }
    }
  } catch (error: any) {
    emit('submitError', { global: [error?.message || 'Unknown error'] });
  } finally {
    isSubmitting.value = false;
  }
}

// Lifecycle hooks
onMounted(() => {
  updateScreenSize()
  if (typeof window !== 'undefined') {
    window.addEventListener('resize', updateScreenSize)
  }
  
  // Track form changes for dirty state
  if (typeof window !== 'undefined') {
    document.addEventListener('input', trackFormChanges)
    document.addEventListener('change', trackFormChanges)
  }
  
  if (props.open) {
    captureInitialFormData()
  }
})

// Focus notifications slot when content updates
watch(
  () => {
    // Get notifications slot content
    return notificationsRef.value?.textContent
  },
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

// Watch for open state changes
watch(() => props.open, (newOpen) => {
  if (newOpen) {
    captureInitialFormData()
  }
})

// Expose state to parent via template refs or composables
defineExpose({
  isDirty,
  isSubmitting,
  effectivePosition
})
</script>