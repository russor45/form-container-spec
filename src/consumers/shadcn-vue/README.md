# Form Container Specification — shadcn-vue consumer example

An application that **uses** a `FormContainer` implementing [Form Container Specification](../../../spec/specification.md) v0.9.0. The specification places requirements on two sides: implementations and the applications that consume them. This example shows the application side; the [reference](../../reference-implementations/shadcn-vue) shows the implementation side.

[CONFORMANCE.md](CONFORMANCE.md) maps every consumer requirement to a test.

## How the component got here

It was installed the shadcn way, into a standard shadcn-vue Vite project:

```bash
pnpm dlx shadcn-vue@2.9.0 add https://raw.githubusercontent.com/russor45/form-container-spec/main/src/reference-implementations/shadcn-vue/public/r/form-container.json
```

A local path to [`form-container.json`](../../reference-implementations/shadcn-vue/public/r/form-container.json) works in place of the URL, which is what this repository uses. The command:

- copies the source into `src/components/base/form-container/`,
- adds the shadcn `button` component in `src/components/ui/button/`,
- installs `reka-ui`, `class-variance-authority` and `@lucide/vue`.

This app keeps the component in `src/components/ui/form-container/`, beside the other shadcn components, so `pnpm registry:sync` moves the installed copy there ([`scripts/move-registry-item.mjs`](scripts/move-registry-item.mjs)). The screens import it from `@/components/ui/form-container`. Nothing imports from the reference, and an ESLint rule keeps it that way.

### Copied files are synced, not edited

The copied source is committed, as in any shadcn project. In this repository it is never edited here: change the reference, run `pnpm registry:build` there, then run these here.

| Script | Does |
| --- | --- |
| `pnpm registry:sync` | Copies the current registry item over the installed files in `src/components/ui/form-container/`. |
| `pnpm registry:check` | Syncs, then fails if a committed file differs from the item. It does not report files that the item has newly added or removed, so check `git status` too. On Windows, Git may print line-ending warnings; they are harmless. |

## Screens

| Screen | Shows | Consumer rules (spec section) |
| --- | --- | --- |
| [`SettingsDialog`](src/screens/SettingsDialog.vue) | Centered dialog with a custom header, a footer outside the form, and shadcn `Select` and `Checkbox` | One heading with `titleId`; `form={formId}` on the submit button; close and cancel controls call `requestClose` (§8.1). Failures become an `error` result (§6). |
| [`EditProfilePanel`](src/screens/EditProfilePanel.vue) | Side panel, bottom sheet on narrow viewports, guarded while dirty | A keyboard-operable "Discard changes" control (§8); a descriptive title (§8.1). |
| [`SignUpDialog`](src/screens/SignUpDialog.vue) | Browser validation, field errors, custom notifications | Every message appears as text, next to its field or in the notifications slot (§6); a server that never answers still settles (§8). |
| [`RecordEditor`](src/screens/RecordEditor.vue) | Inline editor with values loaded after opening, held by the component | Reset held values before each opening, call `resetDirtyBaseline()` once loaded values are in place (§8); confirm before discarding with `onCloseStart`. |
| [`NewProjectSheet`](src/screens/NewProjectSheet.vue) | vee-validate + zod with shadcn `form` components, a `Select`, a `Checkbox` and a cross-field rule, in a guarded side panel | The reference README's [Using a form library](../../reference-implementations/shadcn-vue/README.md#using-a-form-library) pattern, applied in full: a pattern to copy. The container reads vee-validate's values through `:get-values="() => form.values"` (§6, Custom Form Values), so changes from code count and the Checkbox needs no `name`. Every field has an initial value, field errors show only under their fields (§6), and held values are reset before each opening and restart (§8). Browser validation is turned off with `:native-validation="false"`, so zod reports every error (VV-06). No exceptions remain: every test passes, with no `it.fails`. The friction that led here is in [VEE-VALIDATE-FINDINGS.md](VEE-VALIDATE-FINDINGS.md). |

All submissions go through [`settle`](src/lib/submit.ts), which adds a timeout and turns failures into messages. A timeout does not cancel the request, so the server may still complete it. [`fakeApi`](src/lib/fakeApi.ts) stands in for the server; sign up with `taken@example.com`, or name a new project `Taken`, to see a field error.

## Scripts

```bash
pnpm install
pnpm exec playwright install chromium   # once, for the component tests
```

| Script | Does |
| --- | --- |
| `pnpm dev` | Runs the app. |
| `pnpm test` | Unit tests (Node) and component tests (Chromium). |
| `pnpm typecheck` | `vue-tsc`. |
| `pnpm lint` | ESLint. |
| `pnpm build` | Type check and production build. |
