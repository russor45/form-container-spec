# FCS form container for Angular

An Angular implementation of the Form Container Specification v0.9.0: one component for modal, sidebar, drawer and
inline forms. Requires Angular 22. See [CONFORMANCE.md](CONFORMANCE.md) for what has been verified.

## Install

The package is not published. Build it, then add the output to your application:

```sh
cd src/reference-implementations/angular
pnpm install
pnpm build                       # writes the package to src/reference-implementations/angular/dist
cd /path/to/your/app
pnpm add file:/path/to/src/reference-implementations/angular/dist
```

There is no stylesheet to import: the styles come with the component.

## Use

```ts
import { Component, inject, signal } from '@angular/core'
import { FCS_SLOTS, FcsFormContainer, type SubmitHandler } from '@form-container-protocol/angular'

@Component({
  selector: 'app-profile',
  imports: [FcsFormContainer, FCS_SLOTS],
  template: `
    <button type="button" (click)="editing.set(true)">Edit profile</button>

    <fcs-form-container position="right" title="Edit profile" [(open)]="editing" [submitHandler]="save">
      <ng-template fcsContent let-result="submitResult">
        <label>Email <input name="email" type="email" required /></label>
        @if (result?.status === 'error') {
          <p>{{ result.errors.fields?.['email'] }}</p>
        }
      </ng-template>
    </fcs-form-container>
  `,
})
export class Profile {
  private readonly users = inject(Users) // your service
  readonly editing = signal(false)

  // An arrow function: the handler is called without a `this`.
  readonly save: SubmitHandler = async (data) => {
    const saved = await this.users.save(data)
    if (!saved) return { status: 'error', errors: { global: ['Saving failed.'] } }
    return { status: 'success' }
  }
}
```

The fields go in `<ng-template fcsContent>`. Plain child elements are not rendered. Do not add your own `<form>`.

### Properties

| Input | Default | Notes |
| --- | --- | --- |
| `position` | required | `center`, `left`, `right`, `top`, `bottom`, `inline` |
| `open` | required | You control it. `[(open)]` applies close requests for you. |
| `title` | `"Form"` | Default header heading |
| `formKey` | — | A change while open restarts the form |
| `mobilePosition` | derived | Used below the breakpoint |
| `footerPlacement` | `insideForm` | or `outsideForm` |
| `closeOnSuccess` | `true` | |
| `preventCloseWhenDirty` | `false` | Provide a "Discard changes" button that sets `open` to `false`. |
| `nativeValidation` | `true` | `false` sets `novalidate` on the form, so the browser's constraint validation does not block `submitHandler`. For forms that validate in script (§8, Native Submission). |
| `dirtyInactivityMs` | off | Needs `dirtyInactivityHandler` too |
| `debounceMs` | `300` | Delay of `dirtyChange` |
| `lazy` | `false` | Accepted; content is only ever rendered from an opening to its close |

Binding `undefined` gives the default.

### Callbacks

| Specification | Angular |
| --- | --- |
| `onSubmit(data, { submitter })` | `[submitHandler]` (required) |
| `onCloseStart(reason)` | `[closeStartHandler]`; return `false` to stay open |
| `onDirtyInactivity()` | `[dirtyInactivityHandler]` |
| `onOpenChange(false, { reason })` | `(openChange)`, preceded by `(closeRequest)` with `{ reason }` |
| `onDirtyChange(isDirty)` | `(dirtyChange)` |
| `onCloseComplete()` | `(closeComplete)` |

Every promise from `submitHandler` must settle: close requests are rejected until it does.

### State and actions

```html
<fcs-form-container #form="fcsFormContainer" …>…</fcs-form-container>
<p>{{ form.isDirty() ? 'Unsaved changes' : '' }}</p>
<button type="button" (click)="form.restart()">Start over</button>
```

`isDirty`, `isSubmitting` and `submitResult` are signals. The actions are `resetDirtyBaseline()`,
`requestClose('cancel' | 'close-button')`, `retry()` and `restart()`. Components inside a slot can also
`inject(FcsFormContainer)`.

### Slots

`fcsContent` (required), `fcsHeader`, `fcsFooter` and `fcsNotifications` are `ng-template`s. Each receives `formId`,
`titleId`, `isDirty`, `isSubmitting`, `submitResult` and the four actions, as `let-name="name"` variables or all at
once with `let-data`.

```html
<ng-template fcsHeader let-titleId="titleId" let-requestClose="requestClose">
  <h2 [id]="titleId">Edit profile</h2>
  <button type="button" (click)="requestClose('close-button')">Close</button>
</ng-template>

<ng-template fcsFooter let-formId="formId" let-busy="isSubmitting" let-requestClose="requestClose">
  <button type="submit" [attr.form]="formId" [disabled]="busy">Publish</button>
  <button type="button" (click)="requestClose('cancel')">Cancel</button>
</ng-template>
```

- A header slot renders exactly one heading with `[id]="titleId"`.
- With `footerPlacement="outsideForm"`, each submit button needs `[attr.form]="formId"`.
- A notifications slot must show every error and blocked message as text.

### Angular forms

Reactive and template-driven forms work inside the content slot. Put `[formGroup]` on an element such as a `div`, and
give every control a `name`: submit data and dirty tracking come from the DOM's `FormData`. After setting values from
code (`setValue`, `patchValue`, a loaded record), call `resetDirtyBaseline()`. Slot content is re-created on every
opening, but a `FormGroup` you own keeps its values until you reset it.

### Behaviour worth knowing

- All positioned values are modal overlays. Escape and a backdrop click ask to close; `inline` ignores both.
- On mobile (narrower than 768px) `left`, `right` and `top` become `bottom` unless `mobilePosition` says otherwise.
- `autofocus` on an element chooses the initial focus.

### Configuration and styling

```ts
bootstrapApplication(App, {
  providers: [
    provideFormContainer({
      mobileBreakpoint: 640,
      labels: { title: 'Formulaire', submit: 'Enregistrer', cancel: 'Annuler', retry: 'Réessayer' },
    }),
  ],
})
```

`labels.failure` is the message shown when `submitHandler` throws; the exception goes to Angular's `ErrorHandler`.

Styles have zero specificity, so any rule of yours wins. Hooks: classes `fcs-dialog`, `fcs-inline`, `fcs-header`,
`fcs-content`, `fcs-notifications`, `fcs-footer`; `data-position` and `data-state` attributes; custom properties
`--fcs-width`, `--fcs-height`, `--fcs-padding`, `--fcs-radius`, `--fcs-background`, `--fcs-color`,
`--fcs-border-color`, `--fcs-backdrop`. An exit animation on `.fcs-dialog[data-state='closing']` is waited for
before `closeComplete`; inline containers have no exit transition.

## Develop and test

Node 22.22.3+, 24.15+ or 26+, and pnpm. All commands run in `src/reference-implementations/angular/`.

```sh
(cd ../../conformance && pnpm install)    # once: the suite's dependencies
pnpm install
pnpm exec playwright install chromium  # once

pnpm dev                           # the playground
pnpm typecheck                     # sources, tests, playground and templates
pnpm test                          # unit and component tests
pnpm vitest run --project unit tests/unit/focus.spec.ts   # one test file
pnpm test:conformance              # conformance, MUST
pnpm test:conformance:advisory     # conformance, SHOULD
pnpm build                         # the publishable package
```

`playground/` demonstrates every position and option. Source is in `src/`, tests in `tests/`, and the conformance adapter in `tests/conformance/`. Design choices are in
[DECISIONS.md](DECISIONS.md), and open questions about the specification in [AMBIGUITY-LOG.md](AMBIGUITY-LOG.md).
