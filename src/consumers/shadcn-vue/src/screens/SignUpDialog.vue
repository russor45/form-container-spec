<template>
  <FormContainer
    position="center" title="Create account" :labels="{ submit: 'Create account' }"
    :open="open"
    :on-submit="signUp" @update:open="emit('update:open', $event)"
  >
    <template #content="{ submitResult }">
      <div class="grid gap-4">
        <div v-for="field in FIELDS" :key="field.name" class="grid gap-2">
          <Label :for="`${id}-${field.name}`">{{ field.label }}</Label>
          <Input
            :id="`${id}-${field.name}`" v-bind="field.attrs" :name="field.name"
            :aria-describedby="fieldError(submitResult, field.name) ? `${field.name}-error` : undefined"
            :aria-invalid="fieldError(submitResult, field.name) ? true : undefined"
          />
          <p :id="`${field.name}-error`" class="text-sm text-destructive empty:hidden">
            {{ fieldError(submitResult, field.name) }}
          </p>
        </div>
      </div>
    </template>

    <!-- Replacing the default notifications makes this screen present every message (§6). -->
    <template #notifications="{ submitResult }">
      <div v-if="formMessages(submitResult).length" role="alert" class="text-sm text-destructive">
        <p v-for="(message, index) in formMessages(submitResult)" :key="index">{{ message }}</p>
      </div>
      <!-- Field messages are outside the live region, so say that there are some. -->
      <p v-else-if="submitResult?.status === 'error'" class="sr-only">Check the highlighted fields.</p>
    </template>
  </FormContainer>
</template>

<script setup lang="ts">
import { useId, type InputHTMLAttributes } from 'vue'
import { FormContainer, type FormValues, type SubmitResult } from '@/components/ui/form-container'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { api as defaultApi, type Api } from '@/lib/fakeApi'
import { settle, SUBMIT_TIMEOUT_MS } from '@/lib/submit'

const FIELDS: { name: string; label: string; attrs: InputHTMLAttributes }[] = [
  { name: 'email', label: 'Email', attrs: { type: 'email', required: true, autocomplete: 'email' } },
  {
    name: 'password',
    label: 'Password',
    attrs: { type: 'password', required: true, minlength: 8, autocomplete: 'new-password' },
  },
  {
    name: 'confirmPassword',
    label: 'Confirm password',
    attrs: { type: 'password', required: true, autocomplete: 'new-password' },
  },
]

const props = withDefaults(defineProps<{ open: boolean; api?: Api; timeoutMs?: number }>(), {
  api: () => defaultApi,
  // `undefined` falls back to the default timeout of `settle`.
  timeoutMs: undefined,
})

const emit = defineEmits<{ 'update:open': [open: false] }>()

const id = useId()

async function signUp(data: FormValues): Promise<void | SubmitResult> {
  if (data.password !== data.confirmPassword) {
    return { status: 'error', errors: { fields: { confirmPassword: 'Passwords do not match.' } } }
  }
  return settle(props.api.createAccount(data), props.timeoutMs ?? SUBMIT_TIMEOUT_MS)
}

function fieldError(result: SubmitResult | null, name: string): string | undefined {
  return result?.status === 'error' ? result.errors.fields?.[name] : undefined
}

/** The messages that no field on this screen shows. */
function formMessages(result: SubmitResult | null): string[] {
  if (result?.status === 'blocked') return [result.reason]
  if (result?.status !== 'error') return []
  const unplaced = Object.entries(result.errors.fields ?? {})
    .filter(([name]) => !FIELDS.some((field) => field.name === name))
    .map(([name, message]) => `${name}: ${message}`)
  return [...(result.errors.global ?? []), ...unplaced]
}
</script>
