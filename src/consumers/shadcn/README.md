# Form Container Specification — shadcn (React) consumer example

An application that **uses** a `FormContainer` implementing [Form Container Specification](../../../spec/specification.md) v0.3.0. The specification places requirements on two sides: implementations and the applications that consume them. This example shows the application side; the [reference](../../reference-implementations/shadcn) shows the implementation side.

[CONFORMANCE.md](CONFORMANCE.md) maps every consumer requirement to a test.

## How the component got here

It was installed the shadcn way, into a Vite project set up for shadcn/ui on React 19:

```bash
pnpm dlx shadcn@4.23.1 add https://raw.githubusercontent.com/russor45/form-container-protocol/main/src/reference-implementations/shadcn/public/r/form-container.json
```

A local path to [`form-container.json`](../../reference-implementations/shadcn/public/r/form-container.json) works in place of the URL, which is what this repository uses. The command:

- copies the source into `src/components/base/form-container/`,
- adds the shadcn `button` component in `src/components/ui/`, if it is not there,
- installs `radix-ui`, `class-variance-authority` and `lucide-react`.

The component imports `cn` from [`src/lib/utils.ts`](src/lib/utils.ts), so that file has to exist. The screens import the component from `@/components/base/form-container`. Nothing imports from the reference, and an ESLint rule keeps it that way.

### Copied files are synced, not edited

The copied source is committed, as in any shadcn project. In this repository it is never edited here: change the reference, run `pnpm registry:build` there, then run these here.

| Script | Does |
| --- | --- |
| `pnpm registry:sync` | Copies the current registry item over the installed files. |
| `pnpm registry:check` | Syncs, then fails if a committed file differs from the item. It does not report files that the item has newly added or removed, so check `git status` too. On Windows, Git may print line-ending warnings; they are harmless. |

The CLI drops the comment at the top of a file when it copies it, so the installed files differ from the reference by those comments.

## Screens

| Screen | Shows | Consumer rules (spec section) |
| --- | --- | --- |
| [`SettingsDialog`](src/screens/SettingsDialog.tsx) | Centered dialog with a custom header, a footer outside the form, and shadcn `Select` and `Checkbox` | One heading with `titleId`; `form={formId}` on the submit button; close and cancel controls call `requestClose` (§8.1). Failures become an `error` result (§6). |
| [`EditProfilePanel`](src/screens/EditProfilePanel.tsx) | Side panel, bottom sheet on narrow viewports, guarded while dirty | A keyboard-operable "Discard changes" control (§8); a descriptive title (§8.1). |
| [`SignUpDialog`](src/screens/SignUpDialog.tsx) | Browser validation, field errors, custom notifications | Every message appears as text, next to its field or in the notifications slot (§6); a server that never answers still settles (§8). |
| [`RecordEditor`](src/screens/RecordEditor.tsx) | Inline editor with values loaded after opening, held in React state | Reset held values before each opening, call `resetDirtyBaseline()` once loaded values are in place (§8); confirm before discarding with `onCloseStart`. |

All submissions go through [`settle`](src/lib/submit.ts), which adds a timeout and turns failures into messages. A timeout does not cancel the request, so the server may still complete it. [`fakeApi`](src/lib/fakeApi.ts) stands in for the server; sign up with `taken@example.com` to see a field error.

## Scripts

```bash
pnpm install
pnpm exec playwright install chromium   # once, for the component tests
```

| Script | Does |
| --- | --- |
| `pnpm dev` | Runs the app. |
| `pnpm test` | Unit tests (Node) and component tests (Chromium). |
| `pnpm typecheck` | `tsc`. |
| `pnpm lint` | ESLint. |
| `pnpm build` | Type check and production build. |
