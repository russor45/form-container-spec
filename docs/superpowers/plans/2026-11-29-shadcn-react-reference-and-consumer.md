# shadcn (React) Reference Implementation, Conformance Hookup and Consumer Example — Plan

> **For agentic workers:** use superpowers:subagent-driven-development or superpowers:executing-plans, task by task. Steps use `- [ ]`. TDD throughout (superpowers:test-driven-development).

## Context

The repo has one target, **shadcn-vue**: a reference implementation (`src/reference-implementations/shadcn-vue`, distributed as a shadcn-vue registry item), a framework-agnostic DOM conformance suite (`src/conformance`, adapter-driven, already documents a React attribute mapping), and a consumer app (`src/consumers/shadcn-vue`). The protocol claims to be framework-agnostic, but only Vue proves it. This work adds the second target, **shadcn** (React 19 + shadcn/ui on Radix):

1. `src/reference-implementations/shadcn` — a React `FormContainer` implementing `spec/protocol.md` v0.2.0, distributed as a **shadcn registry item** `form-container`.
2. Hook it to `src/conformance` through a React adapter: the MUST run is blocking, and the SHOULD run is advisory.
3. `src/consumers/shadcn` — a Vite + React app that installs the item with the `shadcn` CLI and demonstrates every consumer requirement, with tests.

Decisions (confirmed with the user): **Radix Dialog** (`radix-ui` package) for the positioned forms; **independent copies** of the framework-neutral modules (no link to the Vue copies); tests are **the conformance suite plus React-specific tests**, not a full port of the Vue component tests.

## Global constraints

- AGENTS.md: run `.sh` with `bash`; run PowerShell commands one at a time. Source in `src`, tests in `tests`.
- Save a copy of this plan to `docs/superpowers/plans/2026-11-29-shadcn-react-reference-and-consumer.md` in Task 1's commit.
- Versions: `react`/`react-dom` `^19.2.0`, `radix-ui` `^1.4.0`, `lucide-react`, `class-variance-authority` `^0.7.1`, `clsx`, `tailwind-merge` `^3`, `@vitejs/plugin-react` `^5`, `vite` `^7`, `vitest` `^4`, `@vitest/browser-playwright` `^4`, `playwright` `^1.55`, `tailwindcss` `^4.1` + `@tailwindcss/vite`, `tw-animate-css`, `axe-core`, `typescript` `~5.8`, `eslint` `^9` + `typescript-eslint` + `eslint-plugin-react-hooks`. **`shadcn` CLI pinned exactly**: at Task 1, run `pnpm view shadcn version` and pin that version everywhere (package.json, README install command), as `shadcn-vue@2.9.0` is pinned.
- The CLI rewrites only alias imports, so the component imports `cn` from `@/lib/utils` and `Button` from `@/components/ui/button`, and everything else by relative path inside the one folder `src/components/base/form-container/` (same rule as the Vue item).
- Every browser test fails on any console warning or error it doesn't claim. Copy the setup from `shadcn-vue/tests/component/setup.ts` + `console.ts`. This is what catches Radix's dev warnings and React's key/prop warnings.
- Browser tests render under `<StrictMode>` by default. The conformance adapter does too.
- Commit at the end of each task (conventional commits). Messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## React API (the contract every task builds on)

```tsx
<FormContainer
  ref={handle}                         // React 19 ref-as-prop → FormContainerHandle
  position="right" mobilePosition="bottom"
  open={open} onOpenChange={(open, details) => setOpen(open)}
  onSubmit={save} onCloseStart={confirm} onDirtyChange={…} onCloseComplete={…}
  title="Edit profile" footerPlacement="insideForm" closeOnSuccess preventCloseWhenDirty lazy debounceMs={300}
  // framework-specific, as in Vue:
  description titleLevel={2} mobileBreakpoint={768} closeOnInteractOutside labels className contentClassName
  // slots = render props (Appendix B style); absent ⇒ default, supplied-but-null ⇒ nothing (§8.1)
  header={(slot) => <h2 id={slot.titleId}>…</h2>}
  footer={(slot) => …} notifications={(slot) => …}
  {...restHtmlAttributes}               // applied to the container element
>
  {(slot) => fields}                    // content slot: children, a node or a render function
</FormContainer>
```

- `FormContainerSlotProps` = Vue's (`formId`, `titleId`, `descriptionId`, `isDirty`, `isSubmitting`, `submitResult`, `resetDirtyBaseline`, `requestClose`).
- `FormContainerHandle` has live getters `isDirty`, `isSubmitting`, `submitResult`, `state`, `effectivePosition`, `formId` and `titleId`, plus `resetDirtyBaseline()` and `requestClose(reason)`. It is a stable object that reads the live snapshot, so it is never stale and is still readable after close or unmount.
- `useFormContainerContext()` returns the slot props and throws outside a container. `FormContainerContent`, `FormContainerTitle` and `FormContainerDescription` work as in Vue.
- Index exports mirror `shadcn-vue/.../index.ts`.

## Target layout — `src/reference-implementations/shadcn/`

```
package.json  components.json  registry.json  public/r/form-container.json
vite.config.ts  vitest.config.ts  tsconfig.json  tsconfig.node.json  eslint.config.mjs
playground/{index.html,main.tsx,App.tsx,styles.css}
src/lib/utils.ts                 src/components/ui/button/…  (shadcn button, via CLI)
src/components/base/form-container/
  copied, framework-neutral: machine.ts dirtyNotifier.ts formValues.ts ids.ts positions.ts
                             fieldMessages.ts focus.ts labels.ts devChecks.ts dev.ts positionVariants.ts
  React: types.ts context.ts store.ts useFormContainer.ts useMobileViewport.ts useScrollableTabStop.ts
         FormContainer.tsx PositionedShell.tsx InlineShell.tsx ContainerRegions.tsx FormContainerForm.tsx
         DefaultHeader.tsx DefaultFooter.tsx DefaultNotifications.tsx SurfaceLifetime.tsx RadixTitleAnchor.tsx
         FormContainerContent.tsx FormContainerTitle.tsx FormContainerDescription.tsx index.ts
tests/unit/  tests/component/  tests/conformance/{adapter.tsx,must.test.ts,should.test.ts}
```

## React design notes (where the Vue code does not carry over)

| Concern | Vue reference | React approach |
| --- | --- | --- |
| Reactive snapshot | `shallowReactive` passed to `createFormContainerMachine` | `store.ts`: a snapshot object with accessor properties. Each setter bumps a version and notifies subscribers. Components read it through `useSyncExternalStore(subscribe, getVersion)`. `machine.ts` stays unchanged. |
| Machine creation | in `setup` | Create it in a `useState` initializer and call `machine.mount(open)` there, so the first render (and SSR) already sees `idle`. A layout effect re-arms it with `machine.mount(false)` (this only clears `unmounted`) and its cleanup calls `machine.unmount()`. That makes StrictMode's mount→unmount→mount safe. |
| `afterRender(fn)` (`nextTick`) | `nextTick` | Push onto a queue and bump a tick state. A dependency-free `useLayoutEffect` drains the queue after the next commit. The bump batches with the consumer's pending updates, so the #8 recapture includes them. |
| `open` changes | `watch` | Call `machine.setOpen(open)` in a layout effect on `[open]`. When closed with no surface mounted (inline, or never rendered), schedule `exitComplete` after the commit. |
| #12 exit | `SurfaceLifetime` mount/unmount | Same idea. Radix Presence unmounts `Dialog.Content` after the exit animation, and an effect cleanup in a child reports it. A spurious StrictMode cleanup is harmless because `exitComplete` only acts in `closing`. |
| Value listeners | template `@input`/`@change` both phases | **Native** `addEventListener` on the `<form>` (via a ref callback/effect) for `input`, `change` and **`click`**, in capture and bubble, plus `reset` in capture. `click` is there because Radix Checkbox's hidden bubble input dispatches only `click`. Also a native `submit` listener (React's synthetic submit bubbles through portals in the React tree). |
| Locking focus during submit | pre-render `watch` | Done synchronously in the submit handler after `machine.submit()` returns true, while focus is still in the content. Focus is restored in a layout effect after `inert` is removed, with the same "only if focus is still on the container/body" rule. |
| `inert` | attribute | React 19 boolean `inert` prop. |
| Ids | `claimId(useId())` | Render with `useId()`-based ids. Claim them in a layout effect (and release in its cleanup). Only on a collision, which needs two React roots, set a suffixed id in state. Never claim in an initializer: StrictMode would leak a claim and suffix every id. |
| Mobile viewport | `matchMedia` + ref | `useSyncExternalStore` on `matchMedia('(max-width: bp-0.02px)')`. The server snapshot is `false` (desktop). |
| Breakpoint transition | classes change on the same `DialogContent` | Same. Positioned↔positioned only changes `positionVariants` classes, and the Radix tree is not remounted. |
| Dialog | reka `DialogRoot/Portal/Overlay/Content` | `radix-ui` `Dialog.Root open modal` (no `onOpenChange` effect on visibility), plus `Portal`, `Overlay` and `Content`. On `Content`: `aria-modal="true"`, our `aria-labelledby={titleId}`, `aria-describedby={hasDescription ? descriptionId : undefined}`. `onOpenAutoFocus`, `onFocusOutside` and `onInteractOutside` call `preventDefault`. `onEscapeKeyDown` calls `preventDefault` and then requests `escape` unless the user is composing (`isComposing`). `onPointerDownOutside` calls `preventDefault` and then requests `outside` only for a primary-button click without Ctrl, and only when `closeOnInteractOutside` is set. |
| Radix title warning | `DialogIds` rewrites reka's ids | Radix checks `getElementById(<its own titleId>)` and there is no API to set that id. `RadixTitleAnchor` renders `<Dialog.Title asChild><span hidden /></Dialog.Title>` inside the content. It is hidden, has no heading semantics and is not referenced. The dialog keeps our `aria-labelledby`. A test pins both. |
| `autofocus` | `[autofocus]` attribute | React's `autoFocus` focuses during commit and writes no attribute on the client. Initial focus: if focus is already inside the content when the content is ready, keep it. Otherwise use `getInitialFocusTarget`. |
| Slots absent vs empty | `$slots.x` | `props.header === undefined` ⇒ default. A function returning `null` renders nothing. |

---

### Task 1: Scaffold the React reference and port the framework-neutral core

**Files:** create the package skeleton above (no components yet), `src/lib/utils.ts` (`cn`), `playground/styles.css` (copy `shadcn-vue/playground/styles.css`), and the shadcn `button` via `pnpm exec shadcn@<pin> add button`. Copy the 11 framework-neutral files listed above from `shadcn-vue/src/components/base/form-container/` unchanged. Write a React `types.ts` that exports the same protocol types plus the React props/handle types (with `ReactNode`, `className` and the HTML attributes).

- `package.json`: name `@form-container-protocol/shadcn`, `private`, `type: module`. Scripts as in Vue's (`dev`, `registry:build` = `shadcn build --output public/r`, `typecheck` = `tsc -p tsconfig.json --noEmit && tsc -p tsconfig.node.json --noEmit`, `lint`, `test`, `test:unit`, `test:browser`, `test:conformance`, `test:conformance:advisory`). devDependency `"@form-container-protocol/conformance": "link:../../conformance"`.
- `vitest.config.ts`: mirror `shadcn-vue/vitest.config.ts` with `react()` in place of `vue()`. Projects `unit` (Node), `browser`, `conformance`, `conformance-advisory` (when `FCP_ADVISORY=1`). `optimizeDeps.include` lists `react`, `react-dom`, `react-dom/client`, `radix-ui`, `lucide-react`, `class-variance-authority`, `clsx` and `tailwind-merge`. Keep the `server.fs.allow` for the conformance folder.
- `components.json`: schema `https://ui.shadcn.com/schema.json`, `style: new-york`, `rsc: false`, `tsx: true`, `tailwind.css: playground/styles.css`, `baseColor: neutral`, `cssVariables: true`, `iconLibrary: lucide`, aliases `components @/components`, `ui @/components/ui`, `utils @/lib/utils`, `lib @/lib`, `hooks @/hooks`. `tsconfig.json` has `paths: { "@/*": ["./src/*"] }`, `jsx: react-jsx` and `strict`.
- Port the unit tests from `shadcn-vue/tests/unit/`: `machine`, `dirtyNotifier`, `formValues`, `ids`, `positions`, `utils`. Only the import paths change.

- [ ] Write the ported tests and run them: `pnpm --dir src/reference-implementations/shadcn test:unit`. They fail before the copies exist and pass after.
- [ ] `typecheck` and `lint` are clean.
- [ ] Commit `feat(reference): scaffold shadcn React reference with the protocol core`.

### Task 2: React components (TDD with React-specific browser tests)

**Files:** every React file in the layout. Harness `tests/component/{setup.ts,console.ts,harness.tsx}`: `mount({ props, slots, strict = true })` uses `createRoot` + `flushSync`, keeps `props` mutable with `rerender(changes)`, applies `onOpenChange(false)` to `open` unless told not to, records callbacks as `vi.fn`, and exposes the handle. Do **not** set `IS_REACT_ACT_ENVIRONMENT`: tests use real timers and real input, and act warnings would fail them.

Tests first (`tests/component/`):
- `strict.test.tsx`: under StrictMode, a full open → dirty → submit → success-close → reopen cycle produces one form, unsuffixed ids, exactly one `onCloseComplete` per close and no repeated `onDirtyChange`, and focus moves inside. Mounting and unmounting three times keeps the id stable (no leaked claims).
- `api.test.tsx`: the ref handle shows live state right after a synchronous `input` and stays readable after close and unmount. `useFormContainerContext` works in a nested component and throws outside. Render-prop args reach header, footer, notifications and children. Children work as a plain node or as a function. Render props re-run on a consumer re-render.
- `radix.test.tsx`: no console output with the default header, a custom header, or a description (pins `RadixTitleAnchor` and `aria-describedby`). The dialog's accessible name is the slot heading. Escape during IME composition does not request a close. A context-menu click outside does not request a close. `closeOnInteractOutside={false}` blocks outside closes.
- `controlled.test.tsx`: a controlled `<input value onChange>` field, re-rendered by the consumer, keeps dirty tracking correct. A React `autoFocus` field keeps focus on opening.
- `ids.test.tsx`: two React roots on one page give two containers distinct form and title ids.
- `unit/ssr.test.tsx` (Node, `react-dom/server` `renderToString`): port `shadcn-vue/tests/unit/ssr.test.ts`. An open inline container renders labelled, with no window access and no warnings. Ids are deterministic. Positioned containers render without throwing. A closed container renders no form.

- [ ] Write the tests and run `pnpm --dir src/reference-implementations/shadcn test:browser`. They fail (no `FormContainer`).
- [ ] Implement per the design notes, mirroring each Vue component's markup and classes: `data-fc-region`, `role="status"` with `tabindex="-1"` on notifications, a footer that keeps DOM order equal to visual order, `aria-disabled` (not `disabled`) on the submit button, a form keyed by `openingId`, inline `tabindex="-1"` and `aria-labelledby` on the inline form only, and the `useScrollableTabStop` behavior.
- [ ] Run `test:unit`, `test:browser`, `typecheck` and `lint`. All pass.
- [ ] Commit `feat(reference): shadcn React FormContainer on Radix Dialog`.

### Task 3: Connect the conformance suite

**Files:** `tests/conformance/adapter.tsx`, `must.test.ts`, `should.test.ts` (copy the Vue files; only the adapter import changes). Modify `src/conformance/README.md`.

Adapter (contract in `src/conformance/src/adapter.ts`; Vue example in `shadcn-vue/tests/conformance/adapter.ts`):
- `toReactNode(spec)`: build each element with `createElement`, converting attributes with `domAttributes()`. Rename to React's prop names: `class`→`className`, `for`→`htmlFor`, `tabindex`→`tabIndex`, `readonly`→`readOnly`, `maxlength`/`minlength`→`maxLength`/`minLength`, `autofocus`→`autoFocus`. Map `value`→`defaultValue` and `checked`→`defaultChecked`, but only on `input`, `textarea` and `select` (`option` and `button` keep `value`). Move `selected` options into the `<select>`'s `defaultValue` (an array when `multiple`). Map `on.click` to `onClick`. Attach any other `on.*` handler as a native listener through a ref callback.
- `mount`: create a root on `host` under `<StrictMode>`. Props live in a mutable record, and a `revision` counter is part of each slot renderer's closure, so `update()` re-runs every renderer. `update(changes)` does `Object.assign` and `flushSync(render)`, then awaits `flush()`. `flush()` awaits `setTimeout(0)` twice (React's scheduler tasks run first; the second covers a render scheduled from an effect). `state()` and `actions` read the handle captured at mount. `unmount()` calls `root.unmount()`.
- Capabilities: the same as Vue (`Save`/`Cancel`, `overlay`, `outsideInteractionCloses: true`, `retryLabel: 'Try again'`, 768, `locateRegion` by `data-fc-region`). Import `../../playground/styles.css`.

- [ ] Run `pnpm --dir src/reference-implementations/shadcn test:conformance` and fix the implementation until every MUST passes (it is in the `test` script, so blocking). If a failure comes from a suite assumption the spec does not make, fix the suite with a self-test in `src/conformance/self-test`, run `pnpm --dir src/conformance test` and `coverage:check`, and record the change in the commit.
- [ ] Run `test:conformance:advisory`. Fix the SHOULD failures that apply. Record any that remain as deviations in Task 4's `CONFORMANCE.md`.
- [ ] Re-run the Vue reference's `pnpm test` if the suite changed.
- [ ] `src/conformance/README.md`: name the React adapter as a second complete example (line 66), and in "Known reference deviations" state the result for both references.
- [ ] Commit `test(reference): run the conformance suite against the shadcn React reference`.

### Task 4: Registry item, playground and docs

**Files:** `registry.json` (schema `https://ui.shadcn.com/schema/registry.json`, one item `form-container`, `type: registry:block`, `dependencies: ["radix-ui", "class-variance-authority", "lucide-react"]`, `registryDependencies: ["button"]`, one `registry:component` entry per file in the folder, sorted), generated `public/r/form-container.json`, `tests/unit/registry.test.ts` (port the Vue test, with `react` and `react-dom` in the allowed set and `shadcn build` in the freshness check), `playground/{index.html,main.tsx,App.tsx}` (every position and option, like `shadcn-vue/playground/App.vue`), `README.md`, `CONFORMANCE.md`, `src/reference-implementations/README.md` (add a table row: `shadcn` | React 19 | shadcn/ui on Radix), root `README.md` "Implementations" (add the shadcn registry item).

- [ ] Write the registry test and watch it fail. Write `registry.json`, run `registry:build`, and watch the test pass.
- [ ] `README.md`: structure it like the Vue README (Install with `pnpm dlx shadcn@<pin> add <raw URL>/src/reference-implementations/shadcn/public/r/form-container.json`, Usage, the API tables for props, render-prop slots, handle and context, Examples from Appendices B and D in TSX, Things to know, i18n, SSR, dev warnings, Scripts). Things to know adds the React points: use `defaultValue`/`defaultChecked` or controlled state, `autoFocus`, and the fact that slots re-render on state changes.
- [ ] `CONFORMANCE.md`: for the MUST/SHOULD **auto** requirements, point to the conformance run and `src/conformance/COVERAGE.md`. Attest each **manual** requirement in COVERAGE.md (`FCP-4-default-lazy`, `5-mixed-warning`, `6-library-same-source`, `7-standard-patterns`, `8-library-api-changes`, `8-recapture-skipped`, `8.1-non-landmark-elements`, `10-inline-practices`, `10.1-framework-conventions`) with a React test or a reason. Then list the deviations (expected: the same `lazy=false` and focus-restore deviations as Vue), the interpretations (React batching: toggling `open` within one batch is not observed) and the parts not implemented.
- [ ] Run all gates (`test`, `typecheck`, `lint`). Commit `feat(reference): distribute the shadcn React FormContainer as a registry item`.

### Task 5: Scaffold the consumer and install the component

Mirror Task 2 of `docs/superpowers/plans/2026-11-29-shadcn-vue-consumer-example.md`, in React.

**Files (`src/consumers/shadcn/`):** `package.json` (`fcp-shadcn-consumer`, scripts `dev`, `build` = `tsc -b && vite build`, `typecheck`, `lint`, `test`, `test:unit`, `test:browser`, `registry:sync` = `shadcn add ../../reference-implementations/shadcn/public/r/form-container.json --yes --overwrite`, `registry:check` = `pnpm registry:sync && git diff --exit-code -- src/components/base/form-container`), `index.html`, `vite.config.ts`, `vitest.config.ts` (`unit` + `browser`), `tsconfig*.json` (root `tsconfig.json` carries `paths`, which the CLI reads), `eslint.config.mjs` (ignores `src/components/ui/**` and `src/components/base/form-container/**`; `no-restricted-imports` bans `**/reference-implementations/**`), `components.json` (as Task 1 but `tailwind.css: src/index.css`), `.gitignore`, `.gitattributes` (copy the Vue consumer's), `src/{main.tsx,App.tsx,index.css}`, `src/lib/utils.ts`. Tests: `tests/component/{setup.ts,console.ts,smoke.test.tsx}`, `tests/unit/build.test.ts`.

- [ ] `pnpm install`, then `pnpm exec shadcn@<pin> add button input label textarea select checkbox --yes`, then `pnpm registry:sync`. Expected: `src/components/base/form-container/index.ts` exists and imports resolve through the consumer's aliases. If the files land elsewhere, fix `components.json` or the reference's `registry.json` paths (adding a `target` to each file if necessary), never the copied files.
- [ ] Write the smoke test (an open `center` container is a dialog named "Smoke") and the build test (no `process.env` and no `[FormContainer]` text in the production bundle). Check that each can fail, then that both pass.
- [ ] Run `typecheck`, `lint`, `build` and `registry:check`. All exit 0. Commit `feat(consumer): scaffold shadcn React consumer on the registry item`.

### Task 6: Submission helpers

Copy `src/consumers/shadcn-vue/src/lib/{submit.ts,fakeApi.ts}` and `tests/unit/{submit,fakeApi}.test.ts`. They are framework-neutral: their imports are already `@/components/base/form-container`.
- [ ] The tests fail before the copy and pass after. Commit `feat(consumer): settle every submission with a timeout and specific messages`.

### Task 7: Four screens

The screens and their test lists are **exactly** those of Tasks 4–7 in the Vue consumer plan (behavior, copy, test titles), translated to React. Use `src/consumers/shadcn-vue/src/screens/*.vue` and `tests/component/*.test.ts` as the executable spec. Shared `tests/component/harness.tsx`: `mountScreen(element)` uses `createRoot` under StrictMode, with a controlled `open` that applies `onOpenChange(false)`, plus `stubApi()` and `axeViolations()`.

| Screen | Demonstrates | React-specific notes |
| --- | --- | --- |
| `SettingsDialog.tsx` | custom header with one `titleId` heading and a `close-button` control; `footerPlacement="outsideForm"` with `form={formId}`; shadcn `Select` + `Checkbox` values in the submit data and in dirty tracking; failure shown as text | `isDirty` read through `ref`. **Review focus:** Radix `Select` and `Checkbox` render hidden native inputs only inside a `<form>` with `name`, so check the values and dirty tracking. If it fails, fix the reference under TDD and `registry:sync`. |
| `EditProfilePanel.tsx` | `preventCloseWhenDirty` with a keyboard-operable "Discard changes" (sets `open` false); `right`→`bottom` on mobile | fields use `defaultValue` |
| `SignUpDialog.tsx` | custom `notifications` render prop that presents every message, including unknown fields; native validation; a hang becomes a timeout message | |
| `RecordEditor.tsx` | inline; consumer state reset before each opening; `resetDirtyBaseline()` after the values load (in an effect after the state commit); `onCloseStart` confirmation | controlled `Input`/`Textarea` |

- [ ] One screen at a time: write its test file (fails: module not found), implement it, then run `pnpm --dir src/consumers/shadcn exec vitest run --project browser tests/component/<screen>.test.tsx` until it passes. Commit after each screen.

### Task 8: App shell, docs, final gates

**Files:** `src/App.tsx` (page heading; buttons that open the three dialogs; `RecordEditor` with an Edit button), `tests/component/app.test.tsx` (each dialog returns focus to its button on close; no axe violations), `README.md` and `CONFORMANCE.md` (same structure as the Vue consumer's, with every consumer requirement mapped to a test), root `README.md` (add a "shadcn app" consumer example link).

- [ ] Write the app test, watch it fail, implement, watch it pass.
- [ ] Run the gates one at a time. In `src/consumers/shadcn`: `pnpm test`, `typecheck`, `lint`, `build`, `registry:check`. In `src/reference-implementations/shadcn`: `pnpm test`, `test:conformance:advisory`. In `src/reference-implementations/shadcn-vue`: `pnpm test` (the suite may have changed). In `src/conformance`: `pnpm test`, `coverage:check`.
- [ ] Commit `feat(consumer): shadcn React app shell and conformance docs`.

## Review focus (riskiest points, each pinned by a test)

1. **StrictMode double effects**: machine re-arm, id claims, `SurfaceLifetime` and native listeners (`strict.test.tsx`; the adapter runs StrictMode too).
2. **`afterRender` timing vs React batching**: the #8 success recapture must include the consumer's pending state (conformance `FCP-8` recapture tests).
3. **Radix specifics**: the title/description dev warnings, keeping our `aria-labelledby`, dismissal fully cancelled, body `pointer-events` cleanup between tests (`radix.test.tsx`; conformance focus/modality suites).
4. **Radix form controls** (hidden bubble inputs dispatch `click`/`change`): the consumer settings tests.
5. **shadcn CLI placement and import rewriting** under the consumer's aliases: the registry test and `registry:check`.

## Verification (end to end)

1. `pnpm --dir src/reference-implementations/shadcn test` runs unit, browser and conformance MUST, all green with no unclaimed console output. `test:conformance:advisory` has only the documented deviations.
2. `pnpm --dir src/reference-implementations/shadcn dev` opens the playground. Check each position, the resize across 768px, and the focus trap and Escape by hand.
3. `pnpm --dir src/consumers/shadcn test`, `build`, `registry:check` green. `pnpm --dir src/consumers/shadcn dev` and exercise the four screens.
4. The Vue reference and the conformance self-tests are still green.
5. Chromium is needed once: `pnpm exec playwright install chromium`.
