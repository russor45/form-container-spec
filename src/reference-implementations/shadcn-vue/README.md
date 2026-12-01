# Form Container Specification — shadcn-vue reference implementation

A Vue 3 `FormContainer` that implements [Form Container Specification](../../../spec/specification.md) v0.9.0 on [reka-ui](https://reka-ui.com) with shadcn-vue styling. One `position` property renders a form as a modal dialog, a side sheet, a top or bottom drawer, or an inline form.

- [CONFORMANCE.md](CONFORMANCE.md) maps every implementation requirement to a test and lists the deviations.
- `playground/` demonstrates every position and option.

**Who this is for:** application developers who want to install the component, and library authors who want to see how the specification can be implemented. Application developers can start at [Install](#install) and see the [consumer example](../../consumers/shadcn-vue). Library authors can start at [CONFORMANCE.md](CONFORMANCE.md). See [reference implementations](../README.md) for how the two roles differ.

## Install

This is a [shadcn-vue registry](https://shadcn-vue.com/docs/registry) item, not an npm package. In a shadcn-vue project, run:

```bash
pnpm dlx shadcn-vue@2.9.0 add https://raw.githubusercontent.com/russor45/form-container-protocol/main/src/reference-implementations/shadcn-vue/public/r/form-container.json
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
| `onSubmit` | `(data: FormValues, details: SubmitDetails) => void \| SubmitResult \| Promise<…>` | required | `details.submitter` is the button that submitted, or `null`. Make sure the promise settles. |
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

Additional, framework-specific props:

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `description` | `string` | — | Shown in the default header and referenced by `aria-describedby`. |
| `titleLevel` | `1`–`6` | `2` | Heading level of the title. |
| `mobileBreakpoint` | `number` | `768` | Narrower viewports are mobile. |
| `closeOnInteractOutside` | `boolean` | `true` | Whether a backdrop click requests closure. |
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

Every slot receives `formId`, `titleId`, `descriptionId`, `isDirty`, `isSubmitting`, `submitResult`, `resetDirtyBaseline`, `requestClose`, `retry` and `restart`.

### State and actions

The same state is available in three ways.

```ts
// 1. A template ref on the container.
const container = useTemplateRef('container')
container.value?.isDirty
container.value?.resetDirtyBaseline()
// Also: isSubmitting, submitResult, state, effectivePosition, formId, titleId, requestClose, retry, restart.

// 2. Slot props:  <template #footer="{ isSubmitting, requestClose }">

// 3. In any component rendered inside the container.
const context = useFormContainerContext()
context.requestClose('cancel')
```

To offer a retry, return `{ status: 'error', errors, retryable: true }`. The default notifications then show a button that submits the form again, with the current values and the same submit button. A custom `notifications` slot calls `retry()`.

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

Keep error text outside the `<label>`: the default notifications identify each field by its label text.

## Things to know

- **Initial values.** Use `v-model`, or `:defaultValue` for an uncontrolled field. A one-way `:value` binding is written back on every re-render, and slots re-render when `isDirty` or `isSubmitting` changes, so it overwrites what the user typed.
- **Values between openings.** Values held only by the DOM are discarded on every opening. Values you hold (`v-model`) are re-applied, so reset them before reopening unless you want a draft.
- **One form.** Do not nest a `<form>`, and put every named field in the content slot. Both are warned about in development.
- **Script changes.** Setting `input.value` from script is not observed. Change your own state and call `resetDirtyBaseline()`, or dispatch an `input` event.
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
