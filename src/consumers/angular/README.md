# Form Container Specification — Angular consumer example

An application that **uses** a `FormContainer` implementing [Form Container Specification](../../../spec/specification.md) v0.9.0. The specification places requirements on two sides: implementations and the applications that consume them. This example shows the application side; the [reference](../../reference-implementations/angular) shows the implementation side.

[CONFORMANCE.md](CONFORMANCE.md) maps every consumer requirement to a test.

## How the component got here

Angular has no counterpart of the shadcn registry, so the component is copied in by a script, into a Vite project that compiles Angular ahead of time:

```bash
pnpm component:sync
```

The script copies the reference's `src/lib/` into `src/components/base/form-container/` and writes `index.ts` from the reference's `public-api.ts`. The screens import it from `@/components/base/form-container`. Nothing imports from the reference, and an ESLint rule keeps it that way.

A published package would be the normal way to consume it; the reference's README describes that. Copying keeps this example in step with the other consumers and lets it run without a build step.

### Copied files are synced, not edited

The copied source is committed. It is never edited here: change the reference, then run these here.

| Script | Does |
| --- | --- |
| `pnpm component:sync` | Replaces the installed copy with the reference's current source. |
| `pnpm component:check` | Syncs, then fails if a committed file differs. It does not report files that the reference has newly added or removed, so check `git status` too. On Windows, Git may print line-ending warnings; they are harmless. |

## Screens

| Screen | Shows | Consumer rules (spec section) |
| --- | --- | --- |
| [`SettingsDialog`](src/screens/settings-dialog.html) | Centered dialog with a custom header, a footer outside the form, and native `select` and checkbox controls | One heading with `titleId`; `form` set to `formId` on the submit button; close and cancel controls call `requestClose` (§8.1). Failures become an `error` result (§6). |
| [`EditProfilePanel`](src/screens/edit-profile-panel.html) | Side panel, bottom sheet on narrow viewports, guarded while dirty | A keyboard-operable "Discard changes" control (§8); a descriptive title (§8.1). |
| [`SignUpDialog`](src/screens/sign-up-dialog.html) | Browser validation, field errors, custom notifications | Every message appears as text, next to its field or in the notifications slot (§6); a server that never answers still settles (§8). |
| [`RecordEditor`](src/screens/record-editor.html) | Inline editor with values loaded after opening, held by the component | Reset held values before each opening, call `resetDirtyBaseline()` once loaded values are in place (§8); confirm before discarding with `closeStartHandler`. |

Each screen takes `open` as an input and reports a close request through two outputs: `closeRequest` with the reason, then `openChange`. The parent applies `openChange` to `open`, which is how [`App`](src/app.ts) uses them. The reference's `[(open)]` shorthand would do the same.

All submissions go through [`settle`](src/lib/submit.ts), which adds a timeout and turns failures into messages. A timeout does not cancel the request, so the server may still complete it. [`fakeApi`](src/lib/fakeApi.ts) stands in for the server; sign up with `taken@example.com` to see a field error.

### Differences from the other consumers

- **No UI kit.** The controls are native elements, and `styles.css` is plain CSS. A native `select` and checkbox reach `FormData` on their own, where the shadcn screens need their custom controls to render a hidden input.
- **`SignUpDialog` has its own footer.** The labels of the default footer are set for the whole application with `provideFormContainer`, so a screen that wants its submit button to read "Create account" supplies a footer. The shadcn consumers set the label per container.

## Scripts

```bash
pnpm install
pnpm exec playwright install chromium   # once, for the component tests
```

| Script | Does |
| --- | --- |
| `pnpm dev` | Runs the app. |
| `pnpm test` | Unit tests (Node) and component tests (Chromium). |
| `pnpm typecheck` | `ngc`, which checks the templates too. |
| `pnpm lint` | ESLint. |
| `pnpm build` | Type check and production build. |
