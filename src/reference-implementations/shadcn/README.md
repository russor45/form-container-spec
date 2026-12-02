# Form Container Specification — shadcn (React) reference implementation

A React 19 `FormContainer` that implements [Form Container Specification](../../../spec/specification.md) v0.9.0 on [Radix](https://www.radix-ui.com/primitives) with shadcn/ui styling. One `position` prop renders a form as a modal dialog, a side sheet, a top or bottom drawer, or an inline form.

- [CONFORMANCE.md](CONFORMANCE.md) states how the specification is met and lists the deviations.
- `playground/` demonstrates every position and option.

**Who this is for:** application developers who want to install the component, and library authors who want to see how the specification can be implemented. Application developers can start at [Install](#install) and see the [consumer example](../../consumers/shadcn). Library authors can start at [CONFORMANCE.md](CONFORMANCE.md). See [reference implementations](../README.md) for how the two roles differ.

## Install

This is a [shadcn registry](https://ui.shadcn.com/docs/registry) item, not an npm package. In a shadcn/ui project on React 19, run:

```bash
pnpm dlx shadcn@4.23.1 add https://raw.githubusercontent.com/russor45/form-container-protocol/main/src/reference-implementations/shadcn/public/r/form-container.json
```

A local path to [`public/r/form-container.json`](public/r/form-container.json) works in place of the URL.

- The source is copied into `base/form-container/` under your `components` alias, and is yours from then on. With the default alias, import from `@/components/base/form-container`.
- The item installs `radix-ui`, `class-variance-authority`, `lucide-react` and the shadcn `button` component.
- The component imports `cn` from `@/lib/utils`, the usual shadcn helper. If your project has none, add it.
- Tailwind generates the classes because the source is in your project. The component uses [`tw-animate-css`](https://github.com/Wombosvideo/tw-animate-css) for transitions and the shadcn color tokens (`background`, `foreground`, `primary`, `muted`, `accent`, `destructive`, `border`, `input`, `ring`); [`playground/styles.css`](playground/styles.css) is a complete example.
- With React Server Components, render the container from a file marked `'use client'`.

## Usage

```tsx
'use client'

import { useState } from 'react'
import { FormContainer, type FormValues, type SubmitResult } from '@/components/base/form-container'

async function save(data: FormValues): Promise<SubmitResult> {
  const response = await fetch('/settings', { method: 'POST', body: JSON.stringify(data) })
  if (response.ok) return { status: 'success' }
  return { status: 'error', errors: { global: ['The settings could not be saved.'] } }
}

export function Settings() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>Settings</button>
      <FormContainer position="center" title="Settings" open={open} onOpenChange={setOpen} onSubmit={save}>
        <label>Display name <input name="displayName" required /></label>
      </FormContainer>
    </>
  )
}
```

With several submit buttons, read `submitter` from the second argument, before the first `await`: `onSubmit={(data, { submitter }) => (submitter?.getAttribute('value') === 'publish' ? publish(data) : saveDraft(data))}`.

`onSubmit` is a function whose return value the container reads. It is not a DOM event handler: do not call `preventDefault`, because the container already cancels native submission.

## API

### Props

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `position` | `'center' \| 'left' \| 'right' \| 'top' \| 'bottom' \| 'inline'` | required | An invalid value is ignored. |
| `open` | `boolean` | required | Controlled by you. |
| `onOpenChange` | `(open: false, { reason }) => void` | required | The container asks to be closed. It never sends `true`. |
| `onSubmit` | `(data: FormValues, details: SubmitDetails) => void \| SubmitResult \| Promise<…>` | required | `details.submitter` is the button that submitted, or `null`. Make sure the promise settles. |
| `onCloseStart` | `(reason) => boolean \| Promise<boolean>` | — | Answer `false` to stay open. |
| `onDirtyChange` | `(isDirty: boolean) => void` | — | `isDirty` stayed unchanged for `debounceMs`. |
| `onDirtyInactivity` | `() => void` | — | The form stayed dirty, with no value change, for `dirtyInactivityMs`. |
| `onCloseComplete` | `() => void` | — | The exit transition finished. |
| `title` | `string` | `labels.title` ("Form") | Default header title. |
| `formKey` | `string \| number` | — | What the form shows. A change while open restarts the container. |
| `mobilePosition` | `Position` | derived from `position` | |
| `footerPlacement` | `'insideForm' \| 'outsideForm'` | `'insideForm'` | |
| `closeOnSuccess` | `boolean` | `true` | |
| `preventCloseWhenDirty` | `boolean` | `false` | Provide a way to discard changes. |
| `lazy` | `boolean` | `false` | Content is rendered only while open or closing. |
| `debounceMs` | `number` | `300` | Delay for `onDirtyChange`. |
| `dirtyInactivityMs` | `number` | — | A positive number turns `onDirtyInactivity` on. |

Additional, framework-specific props:

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `description` | `string` | — | Shown in the default header and referenced by `aria-describedby`. |
| `titleLevel` | `1`–`6` | `2` | Heading level of the title. |
| `mobileBreakpoint` | `number` | `768` | Narrower viewports are mobile. |
| `closeOnInteractOutside` | `boolean` | `true` | Whether a backdrop click requests closure. |
| `nativeValidation` | `boolean` | `true` | `false` sets `noValidate` on the form, so the browser's constraint validation does not block `onSubmit`. For forms that validate in script, such as with a form library (spec §8, Native Submission). |
| `labels` | `Partial<FormContainerLabels>` | English | `title`, `submit`, `cancel`, `close`, `retry`, `genericError`. |
| `className` | `string` | — | Classes for the container element. |
| `contentClassName` | `string` | — | Classes for the content region. |

Other HTML attributes are applied to the container element.

### Slots

Slots are render props: functions of the slot data.

| Prop | Purpose |
| --- | --- |
| `children` | Form fields: elements, or a function of the slot data. |
| `header` | Replaces the default header. Render exactly one heading with `id={titleId}`, or `<FormContainerTitle>`. |
| `footer` | Replaces the default Cancel and Save buttons. |
| `notifications` | Replaces the default error and blocked messages. Present every message as text, here or next to its field. |

An absent slot gets the default. A supplied slot that returns `null` renders nothing.

Every slot receives `formId`, `titleId`, `descriptionId`, `isDirty`, `isSubmitting`, `submitResult`, `resetDirtyBaseline`, `requestClose`, `retry` and `restart`. The functions are called while the container renders, so do not call hooks directly in them; render a component instead.

### State and actions

The same state is available in three ways.

```tsx
// 1. A ref on the container. Every property is current when you read it.
const container = useRef<FormContainerHandle>(null)
<FormContainer ref={container} … />
container.current?.isDirty
container.current?.resetDirtyBaseline()
// Also: isSubmitting, submitResult, state, effectivePosition, formId, titleId, requestClose, retry, restart.

// 2. Render props:  footer={({ isSubmitting, requestClose }) => …}

// 3. In any component rendered inside the container.
const context = useFormContainerContext()
context.requestClose('cancel')
```

Reading the `ref` does not re-render your component. To render from the state, use a render prop or the hook.

To offer a retry, return `{ status: 'error', errors, retryable: true }`. The default notifications then show a button that submits the form again, with the current values and the same submit button. A custom `notifications` slot calls `retry()`.

### Showing another record

If the container can stay open while the user picks another record, for example an inline form beside a list, pass the record's id as `formKey`. Its change discards the edits, the result and any submission in progress, and re-creates the content. Focus outside the container stays where it is. `restart()` does the same for the same record. Both skip the close guards, so check `isDirty` first if the changes matter.

### Components

| Component | Purpose |
| --- | --- |
| `FormContainerContent` | Optional wrapper for fields. |
| `FormContainerTitle` | The title heading with the right `id`, for custom headers. |
| `FormContainerDescription` | A description that the dialog references. |

## Examples

These follow [Appendix B](../../../spec/appendices/B-cross-framework-examples.md) and [Appendix D](../../../spec/appendices/D-common-patterns.md).

### Footer outside the form

Submit buttons outside the form need `form={formId}`.

```tsx
<FormContainer
  position="center"
  footerPlacement="outsideForm"
  open={showSettings}
  onOpenChange={setShowSettings}
  onSubmit={saveSettings}
  header={({ titleId }) => <h2 id={titleId}>Application Settings</h2>}
  footer={({ formId, requestClose }) => (
    <>
      <button type="button" onClick={() => requestClose('cancel')}>Cancel</button>
      <button type="submit" form={formId}>Save Settings</button>
    </>
  )}
>
  <label>
    Theme
    <select name="theme">
      <option value="light">Light</option>
      <option value="dark">Dark</option>
    </select>
  </label>
</FormContainer>
```

### Guarded panel

With `preventCloseWhenDirty`, close requests are rejected while there are unsaved changes, so give the user a way to discard them. Setting `open` to `false` bypasses the guards.

```tsx
<FormContainer
  position="right"
  mobilePosition="bottom"
  title="Edit profile"
  preventCloseWhenDirty
  open={showProfile}
  onOpenChange={setShowProfile}
  onSubmit={saveProfile}
  footer={({ requestClose }) => (
    <>
      <button type="button" onClick={() => setShowProfile(false)}>Discard changes</button>
      <button type="button" onClick={() => requestClose('cancel')}>Cancel</button>
      <button type="submit">Update profile</button>
    </>
  )}
>
  <label>First name <input name="firstName" /></label>
</FormContainer>
```

### Confirm before closing

Use `onCloseStart` without `preventCloseWhenDirty`.

```tsx
const container = useRef<FormContainerHandle>(null)

<FormContainer
  ref={container}
  position="inline"
  title="Edit item"
  open={isEditing}
  onOpenChange={setIsEditing}
  onSubmit={saveItem}
  onCloseStart={() => !container.current?.isDirty || window.confirm('Discard changes?')}
>
  <label>Title <input name="title" defaultValue={item.title} /></label>
</FormContainer>
```

### Values loaded after opening

The dirty baseline is captured when the content first renders. If values arrive later, recapture it. The capture waits for state updates made just before the call. The same applies to lazily loaded fields.

```tsx
useEffect(() => {
  if (!open) return
  let superseded = false
  setItem(null)
  loadItem(itemId).then((loaded) => {
    if (superseded) return
    setItem(loaded)
    container.current?.resetDirtyBaseline()
  })
  return () => {
    superseded = true
  }
}, [open, itemId])
```

Handle a failed load too, and refuse to submit until the values are there. Appendix D shows the whole pattern.

### Showing field errors

```tsx
{({ submitResult }) => (
  <>
    <label htmlFor="email">Email</label>
    <input id="email" name="email" aria-describedby="email-error" />
    <span id="email-error">{submitResult?.status === 'error' ? submitResult.errors.fields?.email : ''}</span>
  </>
)}
```

Keep error text outside the `<label>`: the default notifications identify each field by its label text.

## Things to know

- **Initial values.** Use `defaultValue` or `defaultChecked` for an uncontrolled field, or hold the value in state and pass both `value` and `onChange`.
- **Changing a default later.** React ignores a new `defaultValue` on a field that is already there. Load into state, or render the fields once the values have arrived.
- **Autofocus.** `autoFocus` chooses the field that takes focus on opening. Without it, a positioned container focuses the first field.
- **Re-renders.** Slot functions re-run whenever the container's state changes, so keep them free of side effects.
- **Values between openings.** Values held only by the DOM are discarded on every opening. State you hold is applied again, so reset it before reopening unless you want a draft. State inside a component rendered in a slot is discarded too.
- **One form.** Do not nest a `<form>`, and put every named field in the content slot. Both are warned about in development.
- **Script changes.** Setting `input.value` from script, or changing state without a user event, is not observed. Call `resetDirtyBaseline()`, or dispatch an `input` event.
- **Radix form controls.** Give `Select`, `Checkbox` and similar a `name`; they then take part in submit data and dirty tracking.
- **Inline focus.** Closing an inline container removes it without moving focus. Move focus yourself if the user was inside it.

## Internationalization

Every built-in string comes from `labels`. Blank values fall back to English, so labels are never empty.

```tsx
<FormContainer
  labels={{
    title: 'Formular', submit: 'Speichern', cancel: 'Abbrechen', close: 'Schließen',
    retry: 'Erneut versuchen', genericError: 'Etwas ist schiefgelaufen.',
  }}
  …
/>
```

## Server rendering

- An open inline container renders on the server. Positioned containers are portaled and render only in the browser.
- The viewport is treated as desktop until hydrated, so a positioned container opened on first load moves to its mobile position after hydration.
- Ids come from React's `useId()`. If several React roots share one server-rendered page, give each a distinct `identifierPrefix`.

## Development warnings

Warnings are printed unless `process.env.NODE_ENV` is `'production'`. The copied source relies on your bundler defining it, as Vite and webpack do.

## Scripts

| Script | Does |
| --- | --- |
| `pnpm dev` | Runs the playground. |
| `pnpm test` | Unit tests (Node), component tests and the MUST conformance run (Chromium). |
| `pnpm test:conformance:advisory` | The SHOULD conformance run. |
| `pnpm typecheck` | `tsc`. |
| `pnpm lint` | ESLint. |
| `pnpm registry:build` | Writes the registry item to `public/r/`. Run it after changing the component. |

The browser tests need a browser once: `pnpm exec playwright install chromium`.
