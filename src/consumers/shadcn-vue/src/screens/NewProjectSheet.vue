<template>
  <FormContainer
    ref="container" position="right" mobile-position="bottom"
    title="New project" prevent-close-when-dirty
    :native-validation="false" :open="open" :form-key="formKey"
    :on-submit="create"
    @update:open="emit('update:open', $event)"
  >
    <!--
      The reference README's "Using a form library" pattern, applied in full (VEE-VALIDATE-FINDINGS.md).
      vee-validate owns the values; the container's <form> is the only form (no <form> here).
      Every control has a `name`: `componentField` brings it for Input and Select, the Checkbox needs its own.
      zod validates, so the browser's constraint validation is off (VV-06).
    -->
    <template #content="{ restart }">
      <div class="grid gap-4">
        <FormField v-slot="{ componentField }" name="name">
          <FormItem>
            <FormLabel>Name</FormLabel>
            <FormControl>
              <Input type="text" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="email">
          <FormItem>
            <FormLabel>Billing email</FormLabel>
            <FormControl>
              <Input type="email" autocomplete="email" v-bind="componentField" />
            </FormControl>
            <!-- A script value change: the form is told with an `input` event (VV-08). -->
            <Button
              type="button" variant="link" size="sm"
              class="h-auto justify-self-start p-0 underline"
              @click="useAccountEmail"
            >
              Use my account email
            </Button>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="seats">
          <FormItem>
            <FormLabel>Seats</FormLabel>
            <FormControl>
              <Input type="number" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="plan">
          <FormItem>
            <FormLabel>Plan</FormLabel>
            <Select v-bind="componentField">
              <FormControl>
                <SelectTrigger class="w-full">
                  <SelectValue placeholder="Choose a plan" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="plan in PLANS" :key="plan.value" :value="plan.value">
                  {{ plan.label }}
                </SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <div class="grid grid-cols-2 gap-4">
          <FormField v-slot="{ componentField }" name="startDate">
            <FormItem>
              <FormLabel>Start date</FormLabel>
              <FormControl>
                <Input type="date" v-bind="componentField" />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>
          <FormField v-slot="{ componentField }" name="endDate">
            <FormItem>
              <FormLabel>End date</FormLabel>
              <FormControl>
                <Input type="date" v-bind="componentField" />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>
        </div>

        <FormField v-slot="{ value, handleChange }" type="checkbox" name="terms">
          <FormItem>
            <div class="flex items-center gap-2">
              <FormControl>
                <!-- shadcn's documented field has no `name`, so the container would not see it (VV-02). -->
                <Checkbox
                  name="terms" value="on" :model-value="value"
                  @update:model-value="handleChange"
                />
              </FormControl>
              <FormLabel>I accept the terms of service</FormLabel>
            </div>
            <FormMessage />
          </FormItem>
        </FormField>

        <div class="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" @click="useTeamTemplate">
            Use the Team template
          </Button>
          <!-- The container discards only what the DOM holds, so reset vee-validate first (VV-09). -->
          <Button type="button" variant="secondary" @click="form.resetForm(); restart()">Start over</Button>
        </div>
      </div>
    </template>

    <!-- FormMessage already shows field errors, so show only the rest here (VV-04, VV-05). -->
    <template #notifications="{ submitResult }">
      <div
        v-if="submitResult?.status === 'error' && submitResult.errors.global?.length" role="alert"
        class="text-sm text-destructive"
      >
        <p v-for="message in submitResult.errors.global" :key="message">{{ message }}</p>
      </div>
      <p v-else-if="submitResult?.status === 'blocked'" role="alert" class="text-sm text-destructive">
        {{ submitResult.reason }}
      </p>
      <!-- Field messages are outside the live region, so say that there are some (§6). -->
      <p v-else-if="submitResult?.status === 'error'" class="sr-only">Check the highlighted fields.</p>
    </template>

    <!-- The footer wraps (VV-12); "Start over" stays in the content, beside the other value actions. -->
    <template #footer="{ isSubmitting, requestClose }">
      <!-- Guarded close requests are rejected while there are changes, so offer a way out (§8). -->
      <Button
        type="button" variant="ghost" class="mr-auto"
        @click="emit('update:open', false)"
      >
        Discard
      </Button>
      <Button type="button" variant="outline" @click="requestClose('cancel')">Cancel</Button>
      <Button type="submit" :aria-disabled="isSubmitting || undefined">Create project</Button>
    </template>
  </FormContainer>
</template>

<script setup lang="ts">
import { toTypedSchema } from '@vee-validate/zod'
import { useForm } from 'vee-validate'
import { computed, nextTick, useTemplateRef, watch } from 'vue'
import { z } from 'zod'
import { FormContainer, type SubmitResult } from '@/components/ui/form-container'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { api as defaultApi, type Api } from '@/lib/fakeApi'
import { settle } from '@/lib/submit'

const PLANS = [
  { value: 'free', label: 'Free' },
  { value: 'team', label: 'Team' },
  { value: 'enterprise', label: 'Enterprise' },
] as const

// Every field starts as an empty string (VV-07), so "required" is `min(1)`: zod's
// `required_error` only fires for `undefined`.
const schema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Enter a name.')
      .min(3, 'Use at least 3 characters.')
      .max(40, 'Use at most 40 characters.'),
    email: z.string().min(1, 'Enter a billing email.').email('Enter a valid email address.'),
    seats: z.coerce
      .number({ invalid_type_error: 'Enter a number of seats.' })
      .int('Use a whole number of seats.')
      .min(1, 'Use at least 1 seat.'),
    plan: z.enum(['free', 'team', 'enterprise'], { required_error: 'Choose a plan.' }),
    startDate: z.string().min(1, 'Choose a start date.'),
    endDate: z.string().min(1, 'Choose an end date.'),
    // Takes a boolean, not `z.literal(true)`, so that `false` is a valid initial value; gives `true`.
    terms: z.boolean().refine((accepted): accepted is true => accepted, 'Accept the terms to continue.'),
  })
  .refine((project) => project.endDate > project.startDate, {
    message: 'End the project after it starts.',
    path: ['endDate'],
  })

// An initial value for every field the user can change back, so vee-validate's `meta.dirty`
// agrees with the container (VV-07). `plan` has none: a Select cannot go back to no choice.
const INITIAL_VALUES = { name: '', email: '', seats: 1, startDate: '', endDate: '', terms: false }

const props = withDefaults(
  defineProps<{ open: boolean; api?: Api; accountEmail?: string; formKey?: string | number }>(),
  {
    api: () => defaultApi,
    accountEmail: 'ada@example.com',
    formKey: undefined,
  },
)

const emit = defineEmits<{ 'update:open': [open: false] }>()

const container = useTemplateRef('container')
const form = useForm({ validationSchema: toTypedSchema(schema), initialValues: INITIAL_VALUES })

// The container discards only the values the DOM holds, so reset vee-validate's on each opening
// and on each `formKey` change (VV-09).
watch(
  () => props.open,
  (open) => {
    if (open) form.resetForm()
  },
)
// After the render: removing a focused field fires its pending `change`, which would undo the reset.
watch(() => props.formKey, () => form.resetForm(), { flush: 'post' })

/**
 * `setFieldValue` and `setValues` write the inputs without an event, so tell the form (VV-08).
 * `resetDirtyBaseline()` would be wrong: it makes the change the new baseline.
 */
async function notifyValueChange(): Promise<void> {
  await nextTick()
  document.getElementById(container.value!.formId)!.dispatchEvent(new Event('input', { bubbles: true }))
}

async function useAccountEmail(): Promise<void> {
  form.setFieldValue('email', props.accountEmail)
  await notifyValueChange()
}

async function useTeamTemplate(): Promise<void> {
  form.setValues({ plan: 'team', seats: 5 }, false)
  await notifyValueChange()
}

/**
 * The container calls this with its string `data`, which is ignored: vee-validate's parsed values
 * are what the server takes (VV-01). `handleSubmit` gives fully typed values, where `validate()`
 * types them as `Partial` even when valid.
 */
async function create(): Promise<void | SubmitResult> {
  let invalid: SubmitResult | undefined
  const result = await form.handleSubmit(
    async (values) => {
      const outcome = await settle(props.api.createProject(values))
      // Show a server field error where vee-validate shows its own.
      if (outcome?.status === 'error') {
        for (const [name, message] of Object.entries(outcome.errors.fields ?? {})) {
          form.setFieldError(name as keyof typeof values, message)
        }
      }
      return outcome
    },
    ({ errors }) => {
      // Typed `Partial`, but vee-validate lists only the fields that failed, each with a message.
      invalid = { status: 'error', errors: { fields: errors as Record<string, string> } }
    },
  )()
  return invalid ?? result
}

defineExpose({
  isDirty: computed(() => container.value?.isDirty ?? false),
  formDirty: computed(() => form.meta.value.dirty),
})
</script>
