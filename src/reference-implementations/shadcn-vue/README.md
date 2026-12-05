# Form Container Specification — shadcn-vue reference implementation

A Vue 3 `FormContainer` that implements [Form Container Specification](../../../spec/specification.md) v0.9.0 on [reka-ui](https://reka-ui.com) with shadcn-vue styling. One `position` property renders a form as a modal dialog, a side sheet, a top or bottom drawer, or an inline form.

- [CONFORMANCE.md](CONFORMANCE.md) maps every implementation requirement to a test and lists the deviations.
- `playground/` demonstrates every position and option.

**Who this is for:** application developers who want to install the component, and library authors who want to see how the specification can be implemented. Application developers can start at [Install](#install) and see the [consumer example](../../consumers/shadcn-vue). Library authors can start at [CONFORMANCE.md](CONFORMANCE.md). See [reference implementations](../README.md) for how the two roles differ.

## Install

This is a [shadcn-vue registry](https://shadcn-vue.com/docs/registry) item, not an npm package. In a shadcn-vue project, run:

```bash
pnpm dlx shadcn-vue@2.9.0 add https://raw.githubusercontent.com/russor45/form-container-spec/main/src/reference-implementations/shadcn-vue/public/r/form-container.json
```

A local path to [`public/r/form-container.json`](public/r/form-container.json) works in place of the URL.

- The source is copied into `src/components/base/form-container/` and is yours from then on. Import from `@/components/base/form-container`. With a `components` alias other than `@/components` (for example `~/components`), the CLI puts it in `form-container/` directly under that directory.
- The item installs `reka-ui` (2.5 or later is required), `class-variance-authority`, `@lucide/vue` and the shadcn `button` component.
- Tailwind generates the classes because the source is in your project. The component uses [`tw-animate-css`](https://github.com/Wombosvideo/tw-animate-css) for transitions and the shadcn color tokens (`background`, `foreground`, `primary`, `muted`, `accent`, `destructive`, `border`, `input`, `ring`); [`playground/styles.css`](playground/styles.css) is a complete example.

## Usage

```vue
<template>
  <button type="button" @click="open = true">Settings</button>

  <FormContainer
    v-model:open="open" position="center" title="Settings"
    :on-submit="save"
  >
    <template #content>
      <label>Display name <input name="displayName" required></label>
    </template>
  </FormContainer>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { FormContainer, type FormValues, type SubmitResult } from '@/components/base/form-container'

const open = ref(false)

async function save(data: FormValues): Promise<SubmitResult> {
  const response = await fetch('/settings', { method: 'POST', body: JSON.stringify(data) })
  if (response.ok) return { status: 'success' }
  return { status: 'error', errors: { global: ['The settings could not be saved.'] } }
}
</script>
```

Pass the submit handler as `:on-submit`. It is a function property whose return value the container reads, so do not add event modifiers such as `@submit.prevent`: the container already cancels native submission.

## API

### Props

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `position` | `'center' \| 'left' \| 'right' \| 'top' \| 'bottom' \| 'inline'` | required | An invalid value is ignored. |
| `open` | `boolean` | required | Controlled by you. |
| `onSubmit` | `(data: TValues, details: SubmitDetails) => void \| SubmitResult \| Promise<…>` | required | `data` is the form's values, or the result of `getValues`. `details.submitter` is the button that submitted, or `null`. Make sure the promise settles. |
| `onCloseStart` | `(reason) => boolean \| Promise<boolean>` | — | Answer `false` to stay open. |
| `title` | `string` | `labels.title` ("Form") | Default header title. |
| `formKey` | `string \| number` | — | What the form shows. A change while open restarts the container. |
| `mobilePosition` | `Position` | derived from `position` | |
| `footerPlacement` | `'insideForm' \| 'outsideForm'` | `'insideForm'` | |
| `closeOnSuccess` | `boolean` | `true` | |
| `preventCloseWhenDirty` | `boolean` | `false` | Provide a way to discard changes. |
| `lazy` | `boolean` | `false` | Content is rendered only while open or closing. |
| `debounceMs` | `number` | `300` | Delay for `dirtyChange`. |
| `dirtyInactivityMs` | `number` | — | A positive number turns `dirtyInactivity` on, while something listens for it. |
| `onDirtyInactivity` | `() => void` | — | The listener for `dirtyInactivity` (below). |
| `getValues` | `() => TValues` | — | Where the values come from when they are not in the form, such as component state or a form library. Its result is `data` and what dirty tracking compares. Changes to reactive values are seen; report others with `notifyValueChange()`. |
| `valuesEqual` | `(baseline: TValues, current: TValues) => boolean` | — | Replaces the built-in comparison, with or without `getValues`. Synchronous and free of side effects; a throw counts as "not equal". |

`TValues` is inferred from `getValues`, so `onSubmit` receives the type it returns. Without `getValues` it is `FormValues`.

Additional, framework-specific props:

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `description` | `string` | — | Shown in the default header and referenced by `aria-describedby`. |
| `titleLevel` | `1`–`6` | `2` | Heading level of the title. |
| `mobileBreakpoint` | `number` | `768` | Narrower viewports are mobile. |
| `closeOnInteractOutside` | `boolean` | `true` | Whether a backdrop click requests closure. |
| `nativeValidation` | `boolean` | `true` | `false` sets `novalidate` on the form, so the browser's constraint validation does not block `onSubmit`. For forms that validate in script (spec §8, Native Submission). |
| `labels` | `Partial<FormContainerLabels>` | English | `title`, `submit`, `cancel`, `close`, `retry`, `genericError`. |
| `class` | class value | — | Classes for the container element. |
| `contentClass` | class value | — | Classes for the content region. |

Other attributes are applied to the container element.

### Events

| Event | Payload | When |
| --- | --- | --- |
| `openChange` | `(false, { reason })` | The container asks to be closed. It never sends `true`. |
| `update:open` | `false` | Sent with `openChange`, for `v-model:open`. |
| `dirtyChange` | `boolean` | `isDirty` stayed unchanged for `debounceMs`. |
| `dirtyInactivity` | — | The form stayed dirty, with no value change, for `dirtyInactivityMs`. A prop (`onDirtyInactivity`), so that the container knows whether you listen. |
| `closeComplete` | — | The exit transition finished. |

### Slots

| Slot | Purpose |
| --- | --- |
| `content` | Form fields. The default slot is used when `content` is absent. |
| `header` | Replaces the default header. Render exactly one heading with `:id="titleId"`, or `<FormContainerTitle>`. |
| `footer` | Replaces the default Cancel and Save buttons. |
| `notifications` | Replaces the default error and blocked messages. Present every message as text, here or next to its field. |

Every slot receives `formId`, `titleId`, `descriptionId`, `isDirty`, `isSubmitting`, `submitResult`, `resetDirtyBaseline`, `requestClose`, `retry`, `restart` and `notifyValueChange`.

### State and actions

The same state is available in three ways.

```ts
// 1. A template ref on the container.
const container = useTemplateRef('container')
container.value?.isDirty
container.value?.resetDirtyBaseline()
// Also: isSubmitting, submitResult, state, effectivePosition, formId, titleId, requestClose, retry, restart,
// notifyValueChange. The type of the ref is FormContainerExposed.

// 2. Slot props:  <template #footer="{ isSubmitting, requestClose }">

// 3. In any component rendered inside the container.
const context = useFormContainerContext()
context.requestClose('cancel')
```

To offer a retry, return `{ status: 'error', errors, retryable: true }`. The default notifications then show a button that submits the form again, with the current values and the same submit button. A custom `notifications` slot calls `retry()`.

### Values outside the form

Values can live in your own state instead of named inputs. Pass `getValues`, and the container submits and compares what it returns. It keeps a copy of the baseline, so changing the returned object in place is fine.

```vue
<FormContainer
  v-model:open="open" position="center" title="Edit tags"
  :get-values="() => ({ name: state.name, tags: state.tags })" :on-submit="save"
>
  <template #content>
    <label>Name <input v-model="state.name"></label>
    <Button type="button" @click="state.tags.push('urgent')">Add tag</Button>
  </template>
</FormContainer>
```

The built-in comparison treats `Date`s by time, `File`s by name, size, type and date, arrays in order, plain objects key by key, and a key holding `undefined` like a missing key. Anything else is compared by identity. To ignore what doesn't matter, such as surrounding spaces or the order of tags, pass `valuesEqual`.

Changes to reactive values are noticed on their own. Values that Vue does not track, such as a plain object, need a call to `notifyValueChange()` after each change.

### Showing another record

If the container can stay open while the user picks another record, for example an inline form beside a list, pass the record's id as `form-key`. Its change discards the edits, the result and any submission in progress, and re-creates the content. Focus outside the container stays where it is. `restart()` does the same for the same record. Both skip the close guards, so check `isDirty` first if the changes matter.

### Components

| Component | Purpose |
| --- | --- |
| `FormContainerContent` | Optional wrapper for fields. |
| `FormContainerTitle` | The title heading with the right `id`, for custom headers. |
| `FormContainerDescription` | A description that the dialog references. |

## Examples

These follow [Appendix B](../../../spec/appendices/B-cross-framework-examples.md) and [Appendix D](../../../spec/appendices/D-common-patterns.md).

### Footer outside the form

Submit buttons outside the form need `:form="formId"`.

```vue
<FormContainer
  v-model:open="showSettings" position="center" footer-placement="outsideForm"
  :on-submit="saveSettings"
>
  <template #header="{ titleId }">
    <h2 :id="titleId">Application Settings</h2>
  </template>
  <template #content>
    <label>Theme
      <select name="theme"><option value="light">Light</option><option value="dark">Dark</option></select>
    </label>
  </template>
  <template #footer="{ formId, requestClose }">
    <button type="button" @click="requestClose('cancel')">Cancel</button>
    <button type="submit" :form="formId">Save Settings</button>
  </template>
</FormContainer>
```

### Guarded panel

With `prevent-close-when-dirty`, close requests are rejected while there are unsaved changes, so give the user a way to discard them. Setting `open` to `false` bypasses the guards.

```vue
<FormContainer
  v-model:open="showProfile" position="right" mobile-position="bottom"
  :on-submit="saveProfile" prevent-close-when-dirty title="Edit profile"
>
  <template #content>
    <label>First name <input name="firstName"></label>
  </template>
  <template #footer="{ requestClose }">
    <button type="button" @click="showProfile = false">Discard changes</button>
    <button type="button" @click="requestClose('cancel')">Cancel</button>
    <button type="submit">Update profile</button>
  </template>
</FormContainer>
```

### Confirm before closing

Use `on-close-start` without `prevent-close-when-dirty`.

```vue
<FormContainer
  ref="container" v-model:open="isEditing" position="inline"
  title="Edit item" :on-submit="saveItem" :on-close-start="confirmDiscard"
>
  <template #content>
    <label>Title <input name="title" :defaultValue="item.title"></label>
  </template>
</FormContainer>
```

```ts
const container = useTemplateRef('container')
const confirmDiscard = () => !container.value?.isDirty || window.confirm('Discard changes?')
```

### Values loaded after opening

The dirty baseline is captured when the content first renders. If values arrive later, recapture it. The same applies to fields inside async components.

```ts
async function edit(id: string) {
  open.value = true
  record.value = await load(id)
  container.value?.resetDirtyBaseline()
}
```

### Showing field errors

```vue
<template #content="{ submitResult }">
  <label for="email">Email</label>
  <input id="email" name="email" aria-describedby="email-error">
  <span id="email-error">{{ submitResult?.status === 'error' ? submitResult.errors.fields?.email : '' }}</span>
</template>
```

Keep error text outside the `<label>`: the default notifications identify each field by its label text, in the order of the fields in the form. A hidden control that a component renders beside the one the user operates, such as the native `<select>` behind a reka-ui `Select`, takes the label of that visible control.

### Using a form library

A library such as vee-validate holds the values, so pass them with `:get-values="() => form.values"`. vee-validate's values are reactive, so every change counts, including `setFieldValue` from code. With vee-validate and zod, through shadcn-vue's `form` components, trimmed from the consumer example's [`NewProjectSheet`](../../consumers/shadcn-vue/src/screens/NewProjectSheet.vue), whose tests check each point below:

```vue
<FormContainer
  v-model:open="open" position="right" title="New project" prevent-close-when-dirty
  :native-validation="false" :form-key="projectId" :get-values="() => form.values" :on-submit="create"
>
  <template #content="{ restart }">
    <FormField v-slot="{ componentField }" name="name">
      <FormItem>
        <FormLabel>Name</FormLabel>
        <FormControl><Input type="text" v-bind="componentField" /></FormControl>
        <FormMessage />
      </FormItem>
    </FormField>
    <FormField v-slot="{ componentField }" name="email">
      <FormItem>
        <FormLabel>Billing email</FormLabel>
        <FormControl><Input type="email" v-bind="componentField" /></FormControl>
        <Button type="button" variant="link" @click="form.setFieldValue('email', account.email)">
          Use my account email
        </Button>
        <FormMessage />
      </FormItem>
    </FormField>
    <FormField v-slot="{ value, handleChange }" type="checkbox" name="terms">
      <FormItem>
        <FormControl><Checkbox :model-value="value" @update:model-value="handleChange" /></FormControl>
        <FormLabel>I accept the terms of service</FormLabel>
        <FormMessage />
      </FormItem>
    </FormField>
    <Button type="button" @click="form.resetForm(); restart()">Start over</Button>
  </template>

  <!-- FormMessage already shows field errors, so show only the rest here. -->
  <template #notifications="{ submitResult }">
    <div v-if="submitResult?.status === 'error' && submitResult.errors.global?.length" role="alert">
      <p v-for="message in submitResult.errors.global" :key="message">{{ message }}</p>
    </div>
    <p v-else-if="submitResult?.status === 'blocked'" role="alert">{{ submitResult.reason }}</p>
    <p v-else-if="submitResult?.status === 'error'" class="sr-only">Check the highlighted fields.</p>
  </template>
</FormContainer>
```

```ts
const schema = z.object({
  name: z.string().trim().min(1, 'Enter a name.').min(3, 'Use at least 3 characters.'),
  email: z.string().min(1, 'Enter a billing email.').email('Enter a valid email address.'),
  terms: z.boolean().refine((accepted): accepted is true => accepted, 'Accept the terms to continue.'),
})

const form = useForm({
  validationSchema: toTypedSchema(schema),
  initialValues: { name: '', email: '', terms: false },
})

watch(open, (isOpen) => {
  if (isOpen) form.resetForm()
})
watch(projectId, () => form.resetForm(), { flush: 'post' })

async function create(): Promise<void | SubmitResult> {
  let invalid: SubmitResult | undefined
  const result = await form.handleSubmit(
    async (values) => {
      const outcome = await settle(api.createProject(values))
      if (outcome?.status === 'error') {
        for (const [name, message] of Object.entries(outcome.errors.fields ?? {})) {
          form.setFieldError(name as keyof typeof values, message)
        }
      }
      return outcome
    },
    ({ errors }) => {
      invalid = { status: 'error', errors: { fields: errors as Record<string, string> } }
    },
  )()
  return invalid ?? result
}
```

`settle` and `api` are application code: `api.createProject` is the server call, and `settle` turns it into a `SubmitResult` that always settles, with a timeout and the server's messages. The consumer example's [`submit.ts`](../../consumers/shadcn-vue/src/lib/submit.ts) is one way to write it.

- **No second `<form>`.** Use `useForm()`, not vee-validate's `<Form>` component (re-exported by shadcn-vue's `form`), which renders a `<form>` of its own.
- **Submit the parsed values.** `data` is `form.values` as they are, before zod parses them. Submit through `handleSubmit` instead, which gives the parsed, typed values. Its invalid callback's return value is discarded, so keep the error result in a variable, as above. Its `errors` is typed `Partial`, but holds only the fields that failed, so it can be cast to `fields`. `setFieldError` takes a field path, not any string, hence the cast on a server field name.
- **An initial value for every field the user can change back.** The container compares `form.values` with the values it captured on opening. A field that starts `undefined` and is cleared becomes `''`, which differs. (A key that holds `undefined` and a missing key are equal, so `resetForm()` cannot leave a stray difference.) Two consequences for the schema: zod's `required_error` fires only for `undefined`, so an empty string needs `.min(1, …)`; and a checkbox that must be ticked is `z.boolean().refine(…)`, since `z.literal(true)` does not accept `false` as an initial value.
- **Field errors once.** The default notifications repeat every field error, and keep showing an error after vee-validate has cleared it: `submitResult` describes the last submission, and later edits do not update it (spec §6, Result Handling). Show only global messages there, as above, and a screen-reader summary when there are only field errors. A server field error goes to `setFieldError`, so it shows under its field like the others.
- **Changes from code count.** `setFieldValue` and `setValues` change `form.values`, which the container watches, so no event is needed. Do not call `resetDirtyBaseline()` after them: that makes the change the new baseline.
- **Openings and restarts.** The container discards the values that the DOM holds, not vee-validate's. Call `resetForm()` when `open` becomes `true`, and before `restart()`. If you change `formKey`, reset in a watcher on it with `flush: 'post'`: a field that still has focus fires its pending `change` as it is removed, which would write the old value back after an earlier reset.
- **Browser validation runs first.** Constraints such as `type="email"` or `required` block the submission before `onSubmit`, so zod does not run for them (spec §8, Native Submission). `:native-validation="false"` sets `novalidate` on the form, as above, so zod reports every error in one style. The input types still give mobile keyboards and autofill their hints.

## Things to know

- **Initial values.** Use `v-model`, or `:defaultValue` for an uncontrolled field. A one-way `:value` binding is written back on every re-render, and slots re-render when `isDirty` or `isSubmitting` changes, so it overwrites what the user typed.
- **Values between openings.** Values held only by the DOM are discarded on every opening. Values you hold (`v-model`) are re-applied, so reset them before reopening unless you want a draft.
- **One form.** Do not nest a `<form>`, and put every named field in the content slot. Both are warned about in development.
- **Script changes.** Setting `input.value` from script is not observed. Dispatch an `input` event afterwards, or keep the values in your own state and pass `getValues`.
- **Inline focus.** Closing an inline container removes it without moving focus. Move focus yourself if the user was inside it.

## Internationalization

Every built-in string comes from `labels`. Blank values fall back to English, so labels are never empty.

```vue
<FormContainer
  :labels="{ title: 'Formular', submit: 'Speichern', cancel: 'Abbrechen', close: 'Schließen',
             retry: 'Erneut versuchen', genericError: 'Etwas ist schiefgelaufen.' }"
  …
/>
```

## Server rendering

- An open inline container renders on the server. Positioned containers are portaled and render only in the browser.
- The viewport is treated as desktop until mounted, so a positioned container opened on first load moves to its mobile position after hydration.
- Ids come from Vue's `useId()`. If several Vue apps share one server-rendered page, give each a distinct `app.config.idPrefix`.

## Development warnings

Warnings are printed unless `process.env.NODE_ENV` is `'production'`. The copied source relies on your bundler defining it, as Vite and webpack do.

## Scripts

| Script | Does |
| --- | --- |
| `pnpm dev` | Runs the playground. |
| `pnpm test` | Unit tests (Node) and component tests (Chromium). |
| `pnpm typecheck` | `vue-tsc`. |
| `pnpm lint` | ESLint. |
| `pnpm registry:build` | Writes the registry item to `public/r/`. Run it after changing the component. |

The component tests need a browser once: `pnpm exec playwright install chromium`.
