<template>
  <!-- DOM order is the visual order (§8.1): never reorder these with CSS. -->
  <Button type="button" variant="outline" @click="cancel">
    {{ internals.labels.cancel }}
  </Button>
  <!-- `aria-disabled` rather than `disabled`, so a focused button keeps focus while submitting. -->
  <Button type="submit" :form="formAttribute" :aria-disabled="ariaDisabled">
    {{ internals.labels.submit }}
  </Button>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Button } from '../../../ui/button/index.js'
import { useFormContainerContext, useInternals } from '../composables/context.js'

const context = useFormContainerContext()
const internals = useInternals()
const formAttribute = computed(() => (internals.footerPlacement === 'outsideForm' ? context.formId : undefined))
const ariaDisabled = computed(() => context.isSubmitting || undefined)
const cancel = (): void => context.requestClose('cancel')
</script>
