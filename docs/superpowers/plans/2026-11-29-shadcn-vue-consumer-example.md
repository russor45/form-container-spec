# shadcn-vue Consumer Example Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Vue app in `src/consumers/shadcn-vue` that gets `FormContainer` the shadcn way (copied in by the shadcn-vue CLI from the reference's registry) and demonstrates, with tests, every requirement FCP v0.2.0 places on consumers.

**Architecture:** The reference (`src/references/shadcn-vue`) stops being an npm library and becomes a shadcn-vue registry: a `registry.json` describes one item, `form-container`, built into `public/r/form-container.json`. The consumer is a standard shadcn-vue Vite project. It installs that item with `shadcn-vue add <path>`, commits the copied source as shadcn users do, and never imports from the reference. Four screens each demonstrate a group of consumer rules, and browser tests prove them.

**Tech Stack:** Vue 3.5, reka-ui 2, shadcn-vue CLI 2.9.0, Tailwind CSS 4, Vite 7, Vitest 4 (Node and Chromium browser mode), axe-core, TypeScript 5.8, ESLint 9.

**Spec:** `spec/protocol.md` v0.2.0, the requirements whose subject is "consumers" (§1.2, Conformance Classes). Decisions from the conversation: the consumer must consume the reference library from the application developer's perspective; users copy the source into their project the shadcn way.

## Global Constraints

- **Before Task 1:** the reference rebuild from the previous plan is uncommitted. Commit it on its own first (`feat(reference)!: rebuild shadcn-vue reference for FCP v0.2.0`), after the user approves committing.
- The consumer imports the component only as `@/components/base/form-container`, and shadcn parts only as `@/components/ui/*` and `@/lib/utils`. It never imports from `src/references/`; an ESLint `no-restricted-imports` rule enforces this.
- Files the CLI copied into the consumer are never edited by hand there. Changes go into the reference and arrive with `pnpm registry:sync`. `pnpm registry:check` must pass.
- Pinned versions: `shadcn-vue` `2.9.0` exactly, so the CLI's import rewriting does not drift. Otherwise as the reference: `vue` `^3.5.22`, `reka-ui` `^2.5.0`, `vite` `^7`, `vitest` `^4`, `@vitest/browser-playwright` `^4`, `eslint` `^9`, `typescript` `~5.8`, `tailwindcss` `^4.1`, `tw-animate-css`, `axe-core`.
- Follow `.roo/rules/coding-standards.md`: `<template>` before `<script setup lang="ts">`, at most 3 attributes per line, typed props, emits and slots, no `any`, `cn` through computed values.
- Follow `.roo/rules/shadcn-vue.md`: interactive controls are shadcn-vue components (`Button`, `Input`, `Label`, `Textarea`, `Select`, `Checkbox`), added with the CLI.
- Every browser test fails on any console warning or error it does not claim. This is how the tests prove the consumer rules the implementation warns about in development: exactly one titled heading, `form={formId}` in an outside footer, no nested `<form>`, no named field outside the content slot.
- AGENTS.md: run `.sh` files with `bash`; one PowerShell command at a time.
- Commit at the end of each task. Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **A consumer project with other aliases** (`components.json` with `@/components` vs a Nuxt `~/` setup): copied imports must still resolve. Pinned by Task 1's test that every import in the item is relative, a declared package, or one of the two alias specifiers the CLI rewrites.
2. **A production build of the consumer:** no `process.env` left in the bundle and no development warning text shipped. Pinned by Task 2's build test.
3. **reka-backed controls (`Select`, `Checkbox`) inside the form:** their hidden native inputs must put values into the submit data and fire the events dirty tracking listens for. Pinned by Task 4's data and dirty tests. If they fail, the defect is in the reference (or reka's bubble input), so fix the reference under TDD, not the screen.
4. **A server that never answers:** the form must become usable again with a message. Pinned by Task 3's timeout test and Task 6's timeout screen test.
5. **A server error for a field the screen does not render:** the message must still appear as text. Pinned by Task 6's unknown-field test.

---

### Task 1: Publish the reference as a shadcn-vue registry item

**Files:**
- Create: `src/references/shadcn-vue/registry.json`
- Create (generated): `src/references/shadcn-vue/public/r/form-container.json`
- Create: `src/references/shadcn-vue/src/lib/utils.ts` (moved from `src/utils/cn.ts`)
- Create: `src/references/shadcn-vue/src/components/base/form-container/core/dev.ts` (moved from `src/utils/dev.ts`)
- Delete: `src/references/shadcn-vue/src/utils/`, `src/references/shadcn-vue/tsconfig.build.json`, `src/references/shadcn-vue/src/index.ts`
- Modify: every file under `src/references/shadcn-vue/src/components/base/form-container/` that imports `@/utils`, `../../../../utils/dev.js` or `../../../ui/button/index.js`
- Modify: `src/references/shadcn-vue/{package.json,vite.config.ts,components.json,README.md,CONFORMANCE.md}`, `src/references/shadcn-vue/tests/**` and `playground/App.vue` (import paths only), `.roo/rules/shadcn-vue.md` (the "Utils are in" line), root `README.md` ("Implementations" section)
- Test: `src/references/shadcn-vue/tests/unit/registry.test.ts`

**Interfaces:**
- Produces: registry item `form-container` at `src/references/shadcn-vue/public/r/form-container.json`. Installed by the CLI to `<consumer>/src/components/base/form-container/`, whose `index.ts` exports `FormContainer`, `FormContainerContent`, `FormContainerTitle`, `FormContainerDescription`, `useFormContainerContext`, `DEFAULT_LABELS`, `DEFAULT_MOBILE_MAP`, `POSITIONS`, and the types (`FormValues`, `SubmitResult`, `FormContainerSlotProps`, `CloseReason`, …), unchanged from today.
- Produces: script `pnpm registry:build` in the reference.

Why the moves: the CLI rewrites a `cn` import only from `@/lib/utils` (`transformImport` in shadcn-vue 2.9.0), and it rewrites `@/…` aliases but leaves relative paths alone. So `cn` must come from `@/lib/utils`, the Button from `@/components/ui/button`, and `devWarn` must travel inside the item.

- [ ] **Step 1: Write the failing tests** in `tests/unit/registry.test.ts` (Node):

```ts
const root = fileURLToPath(new URL('../..', import.meta.url))
const registry = JSON.parse(readFileSync(join(root, 'registry.json'), 'utf8'))
const item = registry.items.find((i: { name: string }) => i.name === 'form-container')

it('lists every file of the form-container folder, and nothing else', () => {
  // all files under src/components/base/form-container, recursively, as forward-slash paths
  expect(item.files.map((f: { path: string }) => f.path).sort()).toEqual(listFiles('src/components/base/form-container').sort())
  expect(new Set(item.files.map((f: { type: string }) => f.type))).toEqual(new Set(['registry:component']))
})

it('imports only relative files, declared packages, and aliases the CLI rewrites', () => {
  const allowed = new Set(['vue', ...item.dependencies.map((d: string) => d.replace(/(?<=.)@.*$/, '')), '@/lib/utils', '@/components/ui/button'])
  for (const file of item.files) {
    for (const specifier of importsOf(join(root, file.path))) { // static `from '…'` and `import('…')`, in .ts and .vue
      if (!specifier.startsWith('.')) expect(allowed, `${file.path} imports ${specifier}`).toContain(specifier)
    }
  }
})

it('declares the button it depends on', () => {
  expect(item.registryDependencies).toEqual(['button'])
})

it('the committed registry output is up to date', () => {
  const out = mkdtempSync(join(tmpdir(), 'registry-'))
  execFileSync('pnpm', ['exec', 'shadcn-vue', 'build', '--output', out], { cwd: root, shell: true })
  expect(readFileSync(join(out, 'form-container.json'), 'utf8'))
    .toBe(readFileSync(join(root, 'public/r/form-container.json'), 'utf8'))
})
```

- [ ] **Step 2: Run them to verify they fail**

Run: `pnpm --dir src/references/shadcn-vue exec vitest run --project unit tests/unit/registry.test.ts`
Expected: FAIL, `ENOENT … registry.json`.

- [ ] **Step 3: Move the utilities and rewrite imports**

- `src/lib/utils.ts` exports only `cn` (same body as today). `core/dev.ts` exports `isDev` and `devWarn` (same bodies). Delete `src/utils/`.
- In the form-container folder: `cn` from `@/lib/utils`, `devWarn`/`isDev` by relative path to `core/dev.js`, `Button` from `@/components/ui/button`.
- Update tests and the playground to the new paths; `tests/unit/utils.test.ts` imports from `../../src/lib/utils.js` and `../../src/components/base/form-container/core/dev.js`.
- The playground and tests now import `../src/components/base/form-container/index.js`; delete `src/index.ts`.
- `components.json` aliases: `utils` `@/lib/utils`, `lib` `@/lib`.

- [ ] **Step 4: Replace the library build with a registry build**

- `package.json`: add `"private": true`; remove `main`, `types`, `exports`, `files`, `peerDependencies`; replace the `build` script with `"registry:build": "shadcn-vue build --output public/r"`; add devDependency `"shadcn-vue": "2.9.0"`.
- `vite.config.ts`: remove the `lib` mode branch. Delete `tsconfig.build.json`.
- `registry.json`:

```json
{
  "$schema": "https://shadcn-vue.com/schema/registry.json",
  "name": "form-container-protocol",
  "homepage": "https://github.com/russor45/form-container-protocol",
  "items": [
    {
      "name": "form-container",
      "type": "registry:block",
      "title": "Form Container",
      "description": "A form in a modal, sheet, drawer or inline, implementing Form Container Protocol v0.2.0.",
      "dependencies": ["reka-ui@^2.5.0", "class-variance-authority", "@lucide/vue"],
      "registryDependencies": ["button"],
      "files": [{ "path": "src/components/base/form-container/FormContainer.vue", "type": "registry:component" }]
    }
  ]
}
```

with one `files` entry per file in the folder, sorted by path.

- Run `pnpm --dir src/references/shadcn-vue install`, then `pnpm --dir src/references/shadcn-vue registry:build`.

- [ ] **Step 5: Run the tests to verify they pass**

Run: `pnpm --dir src/references/shadcn-vue test`, then `typecheck`, then `lint`
Expected: all pass (previous 314 plus 4), no lint or type errors.

- [ ] **Step 6: Update the docs**

- Reference `README.md`: replace "Install", "Peer dependency" and "Styles" with: `pnpm dlx shadcn-vue@2.9.0 add https://raw.githubusercontent.com/russor45/form-container-protocol/main/src/references/shadcn-vue/public/r/form-container.json` (or a local path to that file); files land in `src/components/base/form-container/`; import from `@/components/base/form-container`; the item installs `reka-ui`, `class-variance-authority`, `@lucide/vue` and the shadcn `button`; Tailwind sees the classes because the source is in the project. Replace the `build` row in "Scripts" with `registry:build`. Change the "Development warnings" note to say the copied source relies on the bundler defining `process.env.NODE_ENV`, as Vite and webpack do.
- `CONFORMANCE.md`: no change to the mappings; update any `src/index.ts` mention.
- `.roo/rules/shadcn-vue.md`: "Utils are in the `src/references/shadcn-vue/src/lib/utils.ts` file."
- Root `README.md` "Implementations": "Reference implementation: [shadcn-vue registry item `form-container`](src/references/shadcn-vue)" and keep the consumer link.

- [ ] **Step 7: Commit**

```bash
git add -A src/references/shadcn-vue .roo/rules/shadcn-vue.md README.md
git commit -m "feat(reference)!: distribute FormContainer as a shadcn-vue registry item"
```

---

### Task 2: Scaffold the consumer app and install the component

**Files:**
- Delete: `src/consumers/shadcn-vue/src/`, `src/consumers/shadcn-vue/src_bak/`, `src/consumers/shadcn-vue/tests/`, `src/consumers/shadcn-vue/README.md` (rewritten in Task 7)
- Create in `src/consumers/shadcn-vue/`: `package.json`, `index.html`, `vite.config.ts`, `vitest.config.ts`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `eslint.config.mjs`, `components.json`, `.gitignore` (`node_modules`, `dist`), `src/main.ts`, `src/App.vue` (placeholder), `src/style.css`, `src/lib/utils.ts`
- Create (CLI): `src/components/ui/{button,input,label,textarea,select,checkbox}/`, `src/components/base/form-container/**`
- Test: `tests/component/setup.ts`, `tests/component/console.ts`, `tests/component/smoke.test.ts`, `tests/unit/build.test.ts`

**Interfaces:**
- Consumes: `public/r/form-container.json` (Task 1).
- Produces: aliases `@/*` → `src/*`; `components.json` aliases `components` `@/components`, `ui` `@/components/ui`, `utils` `@/lib/utils`, `lib` `@/lib`, `composables` `@/composables`; `tests/component/console.ts` exporting `consoleMessages: string[]` and `expectMessage(pattern: RegExp): void` (same as the reference's); scripts `dev`, `build`, `typecheck`, `lint`, `test`, `test:unit`, `test:browser`, `registry:sync`, `registry:check`.

- [ ] **Step 1: Delete the old example and write the project files**

- `package.json`: `"name": "fcp-shadcn-vue-consumer"`, `"private": true`, `"type": "module"`. Scripts: `"dev": "vite"`, `"build": "vue-tsc -b && vite build"`, `"typecheck": "vue-tsc -b --noEmit"`, `"lint": "eslint . --max-warnings 0"`, `"test": "vitest run"`, `"test:unit": "vitest run --project unit"`, `"test:browser": "vitest run --project browser"`, `"registry:sync": "shadcn-vue add ../../references/shadcn-vue/public/r/form-container.json --yes --overwrite"`, `"registry:check": "pnpm registry:sync && git diff --exit-code -- src/components/base/form-container"`. `pnpm.onlyBuiltDependencies`: `["esbuild"]`. Dependencies `vue` and `tailwindcss`/`@tailwindcss/vite`/`tw-animate-css`; everything else the CLI adds.
- Configs mirror the reference (`vite.config.ts` with the Vue and Tailwind plugins and the `@` alias; `vitest.config.ts` with `unit` (Node, `tests/unit/**`) and `browser` (Chromium, 1280×800, `tests/component/**`, setup file) projects; strict `tsconfig`).
- `eslint.config.mjs`: as the reference's, ignoring `src/components/ui/**` and `src/components/base/form-container/**` (copied code, owned upstream), plus `'no-restricted-imports': ['error', { patterns: ['**/references/**'] }]`.
- `components.json`: style `new-york`, `typescript: true`, `tailwind.css` `src/style.css`, `baseColor` `neutral`, `cssVariables: true`, `iconLibrary` `lucide`, aliases as in Interfaces.
- `src/style.css`: Tailwind and `tw-animate-css` imports plus the shadcn tokens, as `src/references/shadcn-vue/playground/styles.css`.
- `src/lib/utils.ts`: the shadcn `cn`.
- `tests/component/setup.ts` and `console.ts`: copy the reference's console-capture setup (fail on unclaimed warnings and errors, reset the viewport, clear the body after each test).

- [ ] **Step 2: Install shadcn parts and the component with the CLI**

Run, from `src/consumers/shadcn-vue`, one command at a time:
- `pnpm install`
- `pnpm exec shadcn-vue add button input label textarea select checkbox --yes`
- `pnpm registry:sync`

Expected: `src/components/base/form-container/index.ts` exists; its `.vue` files import `cn` from `@/lib/utils` and `Button` from `@/components/ui/button`; `reka-ui`, `class-variance-authority` and `@lucide/vue` are in `package.json`. If files land elsewhere, fix `components.json` or the reference's `registry.json` paths, not the copied files.

- [ ] **Step 3: Write the failing tests**

`tests/component/smoke.test.ts`:

```ts
it('renders the installed FormContainer as a dialog named by its title', async () => {
  // mount <FormContainer position="center" :open="true" title="Smoke" :on-submit="() => {}"> with one labelled Input
  await expect.element(page.getByRole('dialog', { name: 'Smoke' })).toBeInTheDocument()
})
```

`tests/unit/build.test.ts` (runs `vite build` into a temp `outDir` once in `beforeAll`, reads every `.js` file):

```ts
it('replaces process.env in the production bundle', () => expect(bundle).not.toContain('process.env'))
it('ships no development warning text', () => expect(bundle).not.toContain('[FormContainer]'))
```

For the build test to see the component, `src/App.vue` renders one `FormContainer` (closed) in this task.

- [ ] **Step 4: Run them**

Run: `pnpm --dir src/consumers/shadcn-vue test`
Expected: both pass once Step 2 is done. Verify each can fail: temporarily rename `src/components/base/form-container/index.ts` and the smoke test fails to import; temporarily change `vite.config.ts` to `build: { minify: false }, mode: 'development'` (via `vite build --mode development` in the test) and the warning-text test fails. Restore both.

- [ ] **Step 5: Verify the gates**

Run: `pnpm --dir src/consumers/shadcn-vue typecheck`, `lint`, `build`, `registry:check`
Expected: all exit 0; `registry:check` prints no diff.

- [ ] **Step 6: Commit**

```bash
git add -A src/consumers/shadcn-vue
git commit -m "feat(consumer)!: rebuild shadcn-vue consumer on the registry item"
```

---

### Task 3: Submission helpers that always settle

**Files:**
- Create: `src/consumers/shadcn-vue/src/lib/submit.ts`, `src/consumers/shadcn-vue/src/lib/fakeApi.ts`
- Test: `src/consumers/shadcn-vue/tests/unit/submit.test.ts`

**Interfaces:**
- Produces (`src/lib/submit.ts`):
  - `export const SUBMIT_TIMEOUT_MS = 10_000`
  - `export class ApiError extends Error { constructor(message: string, readonly field?: string) }` — `message` is user-presentable.
  - `export async function settle(work: Promise<void | SubmitResult>, timeoutMs = SUBMIT_TIMEOUT_MS): Promise<void | SubmitResult>`
- Produces (`src/lib/fakeApi.ts`): `export interface Api { saveSettings(values: FormValues): Promise<void>; saveProfile(values: FormValues): Promise<void>; createAccount(values: FormValues): Promise<void>; loadRecord(id: string): Promise<RecordData>; saveRecord(id: string, values: FormValues): Promise<void> }`, `export interface RecordData { city: string; notes: string }`, `export function createFakeApi(options?: { latencyMs?: number }): Api` (default latency 800 ms; `createAccount` rejects with `new ApiError('That email is already registered.', 'email')` for `taken@example.com`; `loadRecord` resolves `{ city: 'London', notes: 'Head office' }`), `export const api: Api = createFakeApi()`.

Messages (exact copy):
- Timeout: `The server took too long to respond. Try again.`
- Unknown failure: `Could not reach the server. Check your connection and try again.`

- [ ] **Step 1: Write the failing tests**

```ts
it('passes a result through', async () => {
  await expect(settle(Promise.resolve({ status: 'blocked', reason: 'No' }))).resolves.toEqual({ status: 'blocked', reason: 'No' })
})
it('maps an ApiError on a field to a field message', async () => {
  await expect(settle(Promise.reject(new ApiError('Taken.', 'email'))))
    .resolves.toEqual({ status: 'error', errors: { fields: { email: 'Taken.' } } })
})
it('maps an ApiError without a field to a global message', async () => {
  await expect(settle(Promise.reject(new ApiError('Read only.'))))
    .resolves.toEqual({ status: 'error', errors: { global: ['Read only.'] } })
})
it('maps an unknown failure to a connection message without its text', async () => {
  const result = await settle(Promise.reject(new TypeError('fetch failed: ECONNRESET')))
  expect(result).toEqual({ status: 'error', errors: { global: ['Could not reach the server. Check your connection and try again.'] } })
})
it('returns a timeout error when the work does not settle', async () => {
  vi.useFakeTimers()
  const pending = settle(new Promise(() => {}), 50)
  await vi.advanceTimersByTimeAsync(50)
  await expect(pending).resolves.toEqual({ status: 'error', errors: { global: ['The server took too long to respond. Try again.'] } })
})
```

- [ ] **Step 2: Run them to verify they fail**

Run: `pnpm --dir src/consumers/shadcn-vue exec vitest run --project unit tests/unit/submit.test.ts`
Expected: FAIL, cannot find `src/lib/submit`.

- [ ] **Step 3: Implement `settle`, `ApiError` and the fake API**

`settle` races `work` against a timer and clears the timer when `work` settles first.

- [ ] **Step 4: Run them to verify they pass**

Same command. Expected: 5 passed.

- [ ] **Step 5: Commit**

```bash
git add src/consumers/shadcn-vue/src/lib src/consumers/shadcn-vue/tests/unit/submit.test.ts
git commit -m "feat(consumer): settle every submission with a timeout and specific messages"
```

---

### Task 4: Settings dialog — custom header and footer outside the form

Demonstrates §8.1: exactly one heading with `titleId` (MUST), `form={formId}` on outside-footer submit buttons (MUST), a header close control and a footer cancel button that call `requestClose` (SHOULD); and §6 consumer-side exception handling (SHOULD).

**Files:**
- Create: `src/consumers/shadcn-vue/src/screens/SettingsDialog.vue`
- Create: `src/consumers/shadcn-vue/tests/component/harness.ts` (shared by Tasks 4–7)
- Test: `src/consumers/shadcn-vue/tests/component/settings.test.ts`

**Interfaces:**
- Consumes: `settle`, `Api` (Task 3); `FormContainer` (Task 1).
- Produces: `SettingsDialog` with props `open: boolean`, `api?: Api` (default `api`), emits `update:open: [false]`.
- Produces (`harness.ts`): `mountScreen<P>(component: Component, props: P): { props: P (reactive), host: HTMLElement, unmount(): void }`, which applies `update:open` to `props.open`; `stubApi(overrides?: Partial<Api>): Api` (every method a `vi.fn` resolving immediately); `axeViolations(element: Element): Promise<string[]>`; `afterEach` unmount.

Screen: `position="center"`, `footer-placement="outsideForm"`. Header slot: `<h2 :id="titleId">Application settings</h2>` and an icon `Button` (`aria-label="Close"`, `type="button"`) calling `requestClose('close-button')`. Content: `Select` named `theme` (Light `light` default, Dark `dark`), `Select` named `language` (English `en` default, French `fr`), `Checkbox` named `notifications` with value `on`, each with a `Label`. Footer: `Button` Cancel (`type="button"`, `requestClose('cancel')`), `Button` Save (`type="submit"`, `:form="formId"`, `:aria-disabled="isSubmitting || undefined"`). `:on-submit="(data) => settle(api.saveSettings(data))"`.

- [ ] **Step 1: Write the failing tests**

```ts
it('is a dialog named by its own single heading', ...)            // getByRole('dialog', { name: 'Application settings' }); exactly one h1–h6 in it
it('saves through the footer button outside the form', ...)       // click Save → api.saveSettings called with { theme: 'light', language: 'en' }
it('submits the values chosen in shadcn controls', ...)          // choose Dark, check Notifications, Save → { theme: 'dark', language: 'en', notifications: 'on' }
it('reports unsaved changes after changing a shadcn control', ...) // choose Dark → the exposed isDirty is true; choose Light → false
it.each([['Cancel', 'cancel'], ['Close', 'close-button']])('%s asks to close with reason %s', ...) // emitted openChange reason; dialog gone after update:open applied
it('shows a server failure as text', ...)                         // saveSettings rejects new TypeError('x') → dialog shows the connection message
it('has no axe violations', ...)
```

`isDirty` is read through a template ref on the screen: `SettingsDialog` exposes `isDirty` from its `FormContainer` ref (`defineExpose({ isDirty: computed(() => container.value?.isDirty ?? false) })`).

- [ ] **Step 2: Run them to verify they fail**

Run: `pnpm --dir src/consumers/shadcn-vue exec vitest run --project browser tests/component/settings.test.ts`
Expected: FAIL, cannot resolve `SettingsDialog.vue`.

- [ ] **Step 3: Implement `SettingsDialog.vue`** as described above.

- [ ] **Step 4: Run them to verify they pass**

Same command. Expected: all pass with no unclaimed console output. If the two shadcn-control tests fail, follow Review Focus 3: reproduce in the reference with a failing test, fix there, `pnpm registry:sync`.

- [ ] **Step 5: Commit**

```bash
git add src/consumers/shadcn-vue/src/screens/SettingsDialog.vue src/consumers/shadcn-vue/tests/component
git commit -m "feat(consumer): settings dialog with custom header and outside footer"
```

---

### Task 5: Edit profile panel — guarded close with a discard control

Demonstrates §8, Leaving a Guarded Container: with `preventCloseWhenDirty`, a keyboard-operable control that discards changes (MUST); a descriptive default-header title (SHOULD); responsive positioning.

**Files:**
- Create: `src/consumers/shadcn-vue/src/screens/EditProfilePanel.vue`
- Test: `src/consumers/shadcn-vue/tests/component/profile.test.ts`

**Interfaces:**
- Consumes: `mountScreen`, `stubApi` (Task 4); `settle` (Task 3).
- Produces: `EditProfilePanel` with props `open: boolean`, `profile: { firstName: string; lastName: string; email: string }`, `api?: Api`; emits `update:open: [false]`.

Screen: `position="right"`, `mobile-position="bottom"`, `prevent-close-when-dirty`, `title="Edit profile"`. Content: `Input`s `firstName`, `lastName`, `email` (type email) with `:default-value` from `profile`, `Textarea` `bio`, each with a `Label`. Footer slot: `Button` "Discard changes" (`type="button"`, emits `update:open` `false`), `Button` Cancel (`requestClose('cancel')`), `Button` Save (`type="submit"`).

- [ ] **Step 1: Write the failing tests**

```ts
it.each(['Escape', 'Cancel'])('keeps unsaved changes when %s is used', ...)       // type in firstName, press Escape / click Cancel → still open, no openChange
it('discards changes with the keyboard alone', ...)                               // type; press Tab until "Discard changes" is focused; Enter → closed; reopen → firstName is the profile value
it('closes on Cancel when nothing changed', ...)                                   // reason 'cancel'
it('moves to the bottom edge on a narrow viewport', ...)                           // page.viewport(500, 800) → dialog bottom ≈ 800, width ≈ 500
it('has no axe violations', ...)
```

- [ ] **Step 2: Run them to verify they fail**

Run: `pnpm --dir src/consumers/shadcn-vue exec vitest run --project browser tests/component/profile.test.ts`
Expected: FAIL, cannot resolve `EditProfilePanel.vue`.

- [ ] **Step 3: Implement `EditProfilePanel.vue`.**

- [ ] **Step 4: Run them to verify they pass.** Same command; all pass.

- [ ] **Step 5: Commit**

```bash
git add src/consumers/shadcn-vue/src/screens/EditProfilePanel.vue src/consumers/shadcn-vue/tests/component/profile.test.ts
git commit -m "feat(consumer): guarded profile panel with a discard control"
```

---

### Task 6: Sign-up dialog — custom notifications that show every message

Demonstrates §6, Result Handling: a consumer `notifications` slot presents every message as text, in the slot or next to its field (MUST); native constraint validation; a server that hangs.

**Files:**
- Create: `src/consumers/shadcn-vue/src/screens/SignUpDialog.vue`
- Test: `src/consumers/shadcn-vue/tests/component/signup.test.ts`

**Interfaces:**
- Consumes: `settle`, `SUBMIT_TIMEOUT_MS`, `ApiError` (Task 3); `mountScreen`, `stubApi` (Task 4).
- Produces: `SignUpDialog` with props `open: boolean`, `api?: Api`, `timeoutMs?: number` (default `SUBMIT_TIMEOUT_MS`); emits `update:open: [false]`.

Screen: `position="center"`, `title="Create account"`. Fields (shadcn `Input` + `Label`): `email` (`type="email"`, `required`), `password` (`type="password"`, `minlength="8"`, `required`), `confirmPassword` (`type="password"`, `required`). Each field renders `<p :id="`${name}-error`">` with `submitResult.errors.fields[name]` and sets `aria-describedby` to it and `aria-invalid` when present. `onSubmit`: if `password !== confirmPassword` return `{ status: 'error', errors: { fields: { confirmPassword: 'Passwords do not match.' } } }`; otherwise `settle(api.createAccount(data), timeoutMs)`. Notifications slot: inside `role="alert"`, every `errors.global` message, then `"<name>: <message>"` for each field key not in `['email', 'password', 'confirmPassword']`, and for `blocked` the `reason`.

- [ ] **Step 1: Write the failing tests**

```ts
it('lets the browser block invalid fields', ...)                     // Create account with empty fields → api.createAccount not called
it('shows a mismatch next to the confirm field', ...)                // getByText('Passwords do not match.'); confirmPassword aria-describedby → that element; aria-invalid="true"
it('shows a server error for a field next to that field', ...)       // createAccount rejects ApiError('That email is already registered.', 'email') → text next to email
it('shows global messages in the notifications region', ...)         // createAccount rejects ApiError('Sign-ups are paused.') → text inside [role="status"] [role="alert"]
it('shows a message for a field the form does not have', ...)        // stubApi createAccount resolves { status:'error', errors:{ fields:{ referral:'Code expired.' } } } via settle → 'referral: Code expired.' visible
it('becomes usable again with a message when the server hangs', ...) // createAccount never settles, timeoutMs 100 → timeout text visible, isSubmitting false, fields editable
it('has no axe violations after an error', ...)
```

- [ ] **Step 2: Run them to verify they fail**

Run: `pnpm --dir src/consumers/shadcn-vue exec vitest run --project browser tests/component/signup.test.ts`
Expected: FAIL, cannot resolve `SignUpDialog.vue`.

- [ ] **Step 3: Implement `SignUpDialog.vue`.**

- [ ] **Step 4: Run them to verify they pass.** Same command; all pass.

- [ ] **Step 5: Commit**

```bash
git add src/consumers/shadcn-vue/src/screens/SignUpDialog.vue src/consumers/shadcn-vue/tests/component/signup.test.ts
git commit -m "feat(consumer): sign-up dialog presenting every message as text"
```

---

### Task 7: Inline record editor — loaded values, own state, confirmation; then the app and docs

Demonstrates §8: `resetDirtyBaseline()` after values load (SHOULD), consumer-held values reset before each opening (SHOULD), value changes only through events or the API (SHOULD), and `onCloseStart` confirmation; inline position.

**Files:**
- Create: `src/consumers/shadcn-vue/src/screens/RecordEditor.vue`
- Modify: `src/consumers/shadcn-vue/src/App.vue`
- Create: `src/consumers/shadcn-vue/README.md`, `src/consumers/shadcn-vue/CONFORMANCE.md`
- Modify: root `README.md` (consumer link text)
- Test: `src/consumers/shadcn-vue/tests/component/record.test.ts`, `src/consumers/shadcn-vue/tests/component/app.test.ts`

**Interfaces:**
- Consumes: `Api`, `RecordData`, `settle` (Task 3); screens from Tasks 4–6; `mountScreen`, `stubApi` (Task 4).
- Produces: `RecordEditor` with props `open: boolean`, `recordId: string`, `api?: Api`, `confirm?: (message: string) => boolean` (default `window.confirm`); emits `update:open: [false]`.

Screen: `position="inline"`, `title="Edit record"`, `:close-on-success="false"`. Consumer state `reactive<RecordData>` bound with `v-model` to `Input` `city` and `Textarea` `notes`. On `open` becoming `true`: reset state to `{ city: '', notes: '' }`, show "Loading…" as plain text in the content slot, `await api.loadRecord(recordId)`, assign, `await nextTick()`, then `container.value?.resetDirtyBaseline()`. Content shows `Unsaved changes` when the slot's `isDirty` is true. `on-close-start`: `() => !container.value?.isDirty || confirm('Discard unsaved changes?')`. `on-submit`: `settle(api.saveRecord(recordId, data))`.

App: a page heading, buttons that open Settings, Edit profile and Create account, and the `RecordEditor` with an Edit button. Each dialog's `v-model:open` is a `ref(false)`.

- [ ] **Step 1: Write the failing tests**

`record.test.ts`:

```ts
it('is a form landmark named Edit record', ...)                         // getByRole('form', { name: 'Edit record' })
it('is clean once the loaded values are in place', ...)                 // wait for city 'London'; 'Unsaved changes' absent
it('reports unsaved changes after an edit', ...)                        // fill city → 'Unsaved changes' visible
it('starts from the server values on every opening, not the draft', ...) // edit, confirm stub true, Cancel, reopen → 'London', clean
it('asks before discarding and stays open when declined', ...)          // confirm stub false → still open; called with 'Discard unsaved changes?'
it('closes without asking when nothing changed', ...)                  // confirm not called
```

`app.test.ts`:

```ts
it.each(['Settings', 'Edit profile', 'Create account'])('opens %s and returns focus to its button on close', ...)
it('has no axe violations on the page', ...)
```

- [ ] **Step 2: Run them to verify they fail**

Run: `pnpm --dir src/consumers/shadcn-vue exec vitest run --project browser tests/component/record.test.ts tests/component/app.test.ts`
Expected: FAIL, cannot resolve `RecordEditor.vue`; app buttons not found.

- [ ] **Step 3: Implement `RecordEditor.vue` and `App.vue`.**

- [ ] **Step 4: Run them to verify they pass.** Same command; all pass.

- [ ] **Step 5: Write the docs**

- `README.md` (audience: application developers): what this example is (the consumer side of FCP; the reference is the implementation side); how the component got here (`pnpm dlx shadcn-vue@2.9.0 add <url or path>` and the files it created); the rule that copied files are synced, not edited (`registry:sync`, `registry:check`); a table of the four screens and the consumer rules each demonstrates; scripts; `pnpm exec playwright install chromium` once.
- `CONFORMANCE.md`: every consumer requirement in `spec/protocol.md` with its level and the test that demonstrates it, in this order: §6 notifications slot presents every message (MUST) → `signup.test.ts`; §6 catch own exceptions (SHOULD) → `submit.test.ts`, `settings.test.ts` "shows a server failure as text"; §8 reset held values before reopening (SHOULD) → `record.test.ts`; §8 script changes via API or events (SHOULD) → `record.test.ts` (values change only through `v-model`, which dispatches input events); §8 `resetDirtyBaseline` after setting values (SHOULD) → `record.test.ts`; §8 discard control with `preventCloseWhenDirty` (MUST) → `profile.test.ts`; §8 every submission settles (MUST) → `submit.test.ts`, `signup.test.ts` hang test; §8.1 descriptive titles (SHOULD) → every screen; §8.1 one heading with `titleId` in a header slot (MUST) → `settings.test.ts`; §8.1 header close control calls `requestClose('close-button')` (SHOULD) → `settings.test.ts`; §8.1 footer cancel is `type="button"` calling `requestClose('cancel')` (SHOULD) → `settings.test.ts`, `profile.test.ts`; §8.1 `form={formId}` on outside-footer submit buttons (MUST) → `settings.test.ts`. Note that the console-capture setup turns the implementation's development warnings into test failures.
- Root `README.md`: "Consumer example: [shadcn-vue app](src/consumers/shadcn-vue), installed from the registry item".

- [ ] **Step 6: Run every gate**

Run, one at a time in `src/consumers/shadcn-vue`: `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm build`, `pnpm registry:check`; and in `src/references/shadcn-vue`: `pnpm test`.
Expected: all exit 0, no unclaimed console output, no registry diff.

- [ ] **Step 7: Commit**

```bash
git add -A src/consumers/shadcn-vue README.md
git commit -m "feat(consumer): inline record editor, app shell and conformance docs"
```
