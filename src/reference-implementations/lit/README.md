# `<fcs-form-container>`

A Lit 3 custom element implementing the
[Form Container Specification](../../../spec/specification.md) (FCS) v0.9.0: one form that can be
presented as a modal dialog (`center`), an edge panel (`left`, `right`, `top`, `bottom`) or in the
page (`inline`), with the same lifecycle, submission and state behaviour in every position.

It was built from the specification alone. See [AMBIGUITY-LOG.md](AMBIGUITY-LOG.md) for where the
specification needed interpretation, [CONFORMANCE.md](CONFORMANCE.md) for the conformance statement,
and [DESIGN.md](DESIGN.md) for the design.

## Using the element

```ts
import { html } from 'lit'
import '@form-container-spec/lit'

const container = document.createElement('fcs-form-container')

// Configure before opening: the dirty baseline is taken from the content present at opening.
container.position = 'right'
container.formTitle = 'Edit profile'
container.slots = {
  content: ({ submitResult }) => html`
    <label>Name <input name="name" value="Ada" /></label>
    ${submitResult?.status === 'error' ? html`<p>${submitResult.errors.fields?.name}</p>` : ''}
  `,
}
container.onSubmit = async (data) => {
  await save(data) // returning nothing means success
}
container.onOpenChange = (open) => {
  container.open = open // the element never closes itself
}
document.body.append(container)

editButton.addEventListener('click', () => (container.open = true))
```

In a Lit template:

```ts
html`<fcs-form-container
  position="center"
  form-title="New item"
  .open=${this.open}
  .slots=${{ content: () => html`<label>Title <input name="title" /></label>` }}
  .onOpenChange=${(open: boolean) => (this.open = open)}
  .onSubmit=${(data: Record<string, unknown>) => this.create(data)}
></fcs-form-container>`
```

### API

| Property | Attribute | Default |
| --- | --- | --- |
| `position` | `position` | required |
| `open` | `open` | `false` |
| `formTitle` | `form-title` | `"Form"` |
| `formKey` | `form-key` (a string) | none |
| `mobilePosition` | `mobile-position` | left, right, top → bottom; others unchanged |
| `footerPlacement` | `footer-placement` | `insideForm` |
| `closeOnSuccess` | `close-on-success` (`"false"` turns it off) | `true` |
| `nativeValidation` | `native-validation` (`"false"` turns it off) | `true` |
| `preventCloseWhenDirty` | `prevent-close-when-dirty` | `false` |
| `lazy` | `lazy` | `false` |
| `debounceMs` | `debounce-ms` | `300` |
| `dirtyInactivityMs` | `dirty-inactivity-ms` | off |
| `mobileBreakpoint` | `mobile-breakpoint` | `768` |
| `headingLevel` | `heading-level` | `2` |
| `submitLabel`, `cancelLabel` | `submit-label`, `cancel-label` | `"Save"`, `"Cancel"` |
| `onSubmit`, `onOpenChange`, `onCloseStart`, `onDirtyChange`, `onDirtyInactivity`, `onCloseComplete` | property only | — |
| `getValues`, `valuesEqual` | property only | values from the form, built-in comparison |
| `slots` | property only | — |

- **`onSubmit(data, { submitter })`:** `submitter` is the button that submitted the form, or `null` for
  `requestSubmit()`. With several submit buttons, read it before the first `await`.
- **`nativeValidation`:** the browser checks constraint attributes such as `required` and `type="email"`
  before it submits, so `onSubmit` is not called for a form it finds invalid. `false` sets `novalidate` on the
  form, for forms that validate in script (spec §8, Native Submission).
- **State:** `isDirty`, `isSubmitting`, `submitResult` (read-only).
- **Actions:** `resetDirtyBaseline()`, `requestClose('cancel' | 'close-button')`, `retry()`, `restart()`,
  `notifyValueChange()`.
- **Values outside the form** (spec §6, Custom Form Values): set `getValues` to a function that returns
  your values, and the element submits and compares those instead of the form's. It keeps a copy of the
  baseline, so changing the returned object in place is fine. Plain JavaScript has no change detection,
  so call `notifyValueChange()` after each change (an `input` event inside the form also counts).
  `valuesEqual(baseline, current)` replaces the comparison, with or without `getValues`: for example, to
  ignore surrounding spaces or the order of tags. It must not have side effects; a throw counts as "not
  equal".
- **Showing another record:** change `formKey` (or call `restart()`) to discard the edits, the result and
  any submission in progress while the element stays open. Focus outside the element stays where it is.
  Both skip the close guards, so check `isDirty` first if the changes matter.
- **Retrying:** return `{ status: 'error', errors, retryable: true }` to offer a Retry button. It, and
  `retry()`, submit the form again with the current values and the same submit button.
- **Dirty inactivity** is off until both `dirtyInactivityMs` (a positive number) and `onDirtyInactivity`
  are set. The callback runs once the form has stayed dirty, with no value change, for that long. It has no
  event.
- **Events** (do not bubble): `fcs-state-change`, `fcs-open-change`, `fcs-dirty-change`,
  `fcs-close-complete`.

### Slots

`slots` holds render functions `(data) => renderable` named `header`, `content`, `footer` and
`notifications`. Each receives `formId`, `titleId`, `isDirty`, `isSubmitting`, `submitResult`,
`resetDirtyBaseline`, `requestClose`, `retry`, `restart` and `notifyValueChange`. HTML `<slot>` and child elements are **not** used.

### Things to know

- **Your obligations** (spec §8, §8.1): a `header` slot renders exactly one heading with
  `id=${titleId}`; with `preventCloseWhenDirty`, provide a control that discards and closes; every
  `onSubmit` promise settles; outside the form, submit buttons set `form=${formId}`; a
  `notifications` slot presents every message as text.
- **Order matters in markup.** `<fcs-form-container open>` opens as soon as the element exists. Assign
  `slots` and callbacks first, or call `resetDirtyBaseline()` once the content is there (A-41).
- **Your state changed?** Assign a new `slots` object or call `requestUpdate()` (A-42).
- **`this` in slot listeners** is the container, because Lit binds listeners to the rendering host. Use
  arrow functions.
- **Custom form controls** must be form-associated and dispatch a bubbling `input` event (A-40).
- **Values set from script** are not observed until you dispatch `input` or call `notifyValueChange()`.
- **Styling:** the element renders into light DOM, so your CSS applies. Hooks:
  `[data-fcs-container]`, `[data-position]`, `[data-state]`, `[data-fcs-region]`.
- **Shadow roots:** the element works inside your component's shadow root; `formId` and `titleId`
  then resolve within that root.

## Development

Requires Node 22.18+, pnpm 10 and Playwright's Chromium. In `src/reference-implementations/lit/`:

```sh
pnpm install --ignore-workspace
pnpm dev                        # playground (index.html)
pnpm typecheck
pnpm test                       # unit (Node) and component (Chromium) tests
pnpm test:conformance           # conformance suite, MUST (blocking)
pnpm test:conformance:advisory  # conformance suite, SHOULD (advisory)
```

If `src/conformance/node_modules` is missing, run `pnpm install` there first.

## Design in brief

- **Light DOM with render-function slots**, so consumer controls are real descendants of the one
  `<form>` and ids resolve.
- **The §8 state machine is framework-free** ([src/machine.ts](src/machine.ts)) and tested row by row.
- **Native `<dialog>` with `showModal()`** for positioned containers, with `closedby="none"`, own
  Escape and backdrop handling, and a Tab wrap-around. All edge positions are overlays.
- **The `open` setter drives the machine synchronously**; DOM work follows Lit's update, and
  `updateComplete` waits for it.
- **Submission locking uses `inert`**, which keeps values in the form data.
- **Content is re-created on each later opening and restart**, so entered values do not carry over.
