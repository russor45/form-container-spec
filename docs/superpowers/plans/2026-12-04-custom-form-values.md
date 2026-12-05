# Plan: Custom form values (value source + equality override)

## Context

Today the container reads form values from the page (`new FormData(form)`) to build submit data and to track `isDirty`. When the values live somewhere else, such as a form library or component state, apps need workarounds: hidden named inputs, a synthetic `input` event after every change made by code, and so on. These are recorded as VV-02, VV-07, VV-08 and VV-09 in [VEE-VALIDATE-FINDINGS.md](../../../src/consumers/shadcn-vue/VEE-VALIDATE-FINDINGS.md).

We add one **optional** spec feature, "Custom form values", made of three parts. An implementation supports all three or none:

| API | What it does |
| --- | --- |
| `getValues?: () => Record<string, unknown>` (prop) | When given, the container reads values from it, not from the page, for submit data and dirty tracking. The container still owns the baseline, comparison, debounce, inactivity timer, and every recapture. |
| `valuesEqual?: (baseline, current) => boolean` (prop) | The escape hatch: replaces the container's built-in comparison. Works with or without `getValues`. |
| `notifyValueChange()` (action) | Tells the container that values changed through code. This is the portable way to report it. Implementations MAY also detect changes themselves, for example through Vue reactivity. |

It's a MAY in the spec: shadcn-vue and Lit support it, while Angular and shadcn React record "not supported". Existing consumers behave exactly as today. Normative text names no form library.

Scope, as decided: spec, conformance suite, shadcn-vue reference + playground, the shadcn-vue vee-validate consumer (migrated), the Lit reference (so the tour can show it live), a tour lesson, and a docs sweep.

Out of scope: the "a `void` result is success" friction. That belongs to Result Handling, not dirty tracking.

---

## Task 1: Spec — spec/specification.md (v0.9.0 draft, still unreleased)

- **§4 Props:** add `getValues` and `valuesEqual` to the interface and to the defaults table. Both default to `undefined`, which means values come from the `<form>` and the §8 comparison is used. Line 166 already requires callbacks to be function-valued properties, which covers both.
- **§6 Submit Data:** replace the "integrates a form library MAY" paragraph (line 257) with a new **Custom Form Values** subsection:
  - An implementation MAY support it. If it does, it MUST support all three parts.
  - When `getValues` is provided, "form values" everywhere (submit `data`, baseline, comparisons) means its return value. `data` is that value.
  - Implementations MUST store the baseline as a copy, so that later changes to the returned object can't change it. Plain objects and arrays are copied recursively. Other values are kept as they are.
  - The source in effect when a baseline is captured stays in use until the next capture.
  - If `getValues` throws while collecting `data` in #2, the submission is treated as Throws. If it throws during a dirty check, `isDirty` is unchanged and the error is reported.
  - An implementation that builds in a form library can do it as a built-in value source, which keeps the old MAY's meaning.
  - Note: native constraint validation still runs on the DOM controls.
  - Consumers SHOULD return plain data cheaply and synchronously.
- **§7 Actions:** add `notifyValueChange()`. It takes effect in the open states and is an observable value change. Implementations that support custom form values MUST expose it.
- **§8 Dirty Tracking:**
  - Add to the list of observable value changes: a call to `notifyValueChange()`, plus changes the implementation detects in the value source (MAY).
  - Define the **default comparison for supplied values** (from line 420 on). Recommended rule: an own key whose value is `undefined` equals a missing key (fixes the VV-07 class of mismatch).

    | Value | Equal when |
    | --- | --- |
    | Primitives | SameValueZero |
    | `Date` | Same time value |
    | `File` | The existing file rule |
    | Arrays | Equal elements, in the same order |
    | Plain objects | Same own enumerable keys, with equal values |
    | Anything else | Same object (identity) |

  - **`valuesEqual`:** when provided, it's used for every comparison, and `isDirty = !valuesEqual(baseline, current)`. Without `getValues`, both arguments are in the submit-data shape (§6).
    - Consumer MUST: synchronous, deterministic, no side effects, mutates neither argument.
    - If it throws, the values count as **not equal** (unsaved work is protected) and the error is reported.
- **§11:** add `notifyValueChange` to the slot actions table (around line 731).
- **docs/CHANGELOG.md:** add an entry under "Unreleased — v0.9.0 draft → Added", citing VV-02/07/08/09.

## Task 2: Conformance suite — src/conformance

- src/adapter.ts:
  - add `getValues` and `valuesEqual` to `SpecProps`
  - add an optional `notifyValueChange` to `Mounted.actions`
  - add `customFormValues?: boolean` to `Capabilities`
- New suite `src/suites/values.ts`, following the existing `capabilities`/`test.skip` pattern (e.g. `semantics.ts:244`). It covers:
  - `data` equals the `getValues()` result, with no named controls present
  - `notifyValueChange()` makes the form dirty, and changing back makes it clean
  - the baseline doesn't follow mutation of the returned object
  - the default structured comparison (`Date`, nested objects, `undefined` keys)
  - `valuesEqual` overrides the comparison, both with `getValues` and in FormData mode
  - a throwing `valuesEqual` counts as dirty
  - `preventCloseWhenDirty`, the recapture after `success`, `resetDirtyBaseline`, and the inactivity restart all work with the supplied source
- src/requirements.ts: replace `FCS-6-library-same-source` (manual) with new `FCS-6-values-*` and `FCS-8-equal-*` IDs, and register the suite in `src/index.ts`. Regenerate COVERAGE.md with `pnpm coverage:check`. Update the README's list of callbacks and actions.

## Task 3: shadcn-vue reference — src/reference-implementations/shadcn-vue

The machine already reads values through `captureValues` and compares them through `valuesEqual`, so the change stays small.

- formValues.ts: add the default structured equality and a `cloneValues` that unwraps Vue proxies with `toRaw` (a plain `structuredClone` fails on proxies). Keep the existing FormData functions.
- machine.ts:
  - Make the snapshot opaque, with three effects: `captureValues(): unknown | null`, `compareValues(a, b)` and `toSubmitData(snapshot)`. Use them in `recaptureBaseline`, `evaluateDirty` (including the `observed` recheck) and `submit`.
  - Wrap `compareValues` so that a throw means "not equal".
  - Add `notifyValueChange()`, which runs the same path as a DOM value change.
- useFormContainer.ts:
  - Build the effects from the props: FormData mode vs `getValues` mode, and the `valuesEqual` override.
  - Add a `watch(() => props.getValues?.(), …, { deep: true, flush: 'sync' })` routed through the same gate as `handleValueChange`, so the events a restart itself causes are still ignored (VV-13).
  - Expose `notifyValueChange` in `defineExpose`, the slot props and the context.
- types.ts, FormContainer.vue:
  - New props and slot member.
  - Make the component generic (`generic="TValues extends Record<string, unknown> = FormValues"`) so that `onSubmit`'s `data` is typed from `getValues`. Check with `vue-tsc`; fall back to `Record<string, unknown>` if the default type parameter isn't supported.
- devChecks.ts: leave the named-control check as it is. It only looks at named controls, so it's unaffected.
- Tests:
  - `tests/unit/formValues.test.ts`: equality and clone, including reactive proxies
  - `tests/unit/machine.test.ts`: custom compare at capture and recapture, throw → dirty, source switch at capture
  - new `tests/component/values.test.ts`: reactive detection, `notifyValueChange`, `data`, guard, restart/`formKey`, success recapture
  - `tests/conformance/adapter.ts`: pass the new props, set `customFormValues: true`
- playground/App.vue: new section "Values outside the form (getValues, valuesEqual)":
  - a tag list held in a `ref` with no named input
  - an "Add sample tag" button that changes it from code
  - a name field whose `valuesEqual` ignores surrounding spaces
  - events logged to the existing log
- README.md: add the props and action to the API tables, and rewrite "Using a form library" (line 237):
  - Values: `:get-values="() => form.values"`.
  - Drop: the hidden-name guidance and the `dispatchEvent` in `useAccountEmail`.
  - Keep: `resetForm` before `restart()`/`formKey`.
  - The section stays a trimmed copy of the consumer screen.
- CONFORMANCE.md: replace "Form-library values do not apply" (line 30) and the MAY note (line 137) with rows that point to the new tests.
- Run `pnpm registry:build` to regenerate `public/r/form-container.json`.

## Task 4: shadcn-vue consumer — src/consumers/shadcn-vue

- Run `pnpm registry:sync` to pull in the updated component.
- src/screens/NewProjectSheet.vue:
  - Add: `:get-values="() => form.values"`.
  - Remove: the checkbox's `name`/`value`, the `input` dispatches in "Use my account email" and "Use the Team template", and anything kept only so that FormData sees a value.
- Update `tests/component/project.test.ts`. The VV-08 test must still prove that Escape is blocked after a change made by code.
- VEE-VALIDATE-FINDINGS.md: add a VV-14 entry, "Custom form values", that shows the glue removed (with a line count). Add "Superseded by VV-14" notes to VV-02 and VV-08, and update the summary table. Update the consumer README and CONFORMANCE.md where they describe the pattern.

## Task 5: Lit reference — src/reference-implementations/lit

- src/form-data.ts: add the structured equality and clone. The references are independent, so this is a separate copy by design.
- src/form-container.ts:
  - Add `getValues` and `valuesEqual` properties (`attribute: false`).
  - Add a public `notifyValueChange()` method and put it in the slot data.
  - Route the three places that build `new FormData(...)` (`collectData` around line 387, the baseline around 399, `computeDirty` around 401) through one value-source helper.
  - Lit has no reactivity, so detection comes only from DOM events and `notifyValueChange()`.
- `src/types.ts` (slot data), tests (unit, component), and the conformance adapter capability. Update the README, CONFORMANCE.md, and a `playground.ts` section that mirrors the shadcn-vue one.

## Task 6: Tour — src/tour (runs on Lit; the package links to Lit's source, so no build step)

- New lesson `src/lessons/10-values-elsewhere.ts`, "The values aren't in the form":
  - **Typical side** (`src/naive/typical-held-values.ts`): a hand-rolled dialog that compares FormData. Its tag picker keeps its value in JS, so adding a tag goes unnoticed and Escape loses it.
  - **FCS side:** `getValues` + `notifyValueChange()`, and `valuesEqual` that ignores tag order and case.
  - Steps use `done` predicates on `dirty-change`. The code panel uses the illustrative React-like syntax. Spec link: §6 Custom Form Values; "more" links to §8.
- Move the sandbox to lesson 11: `10-sandbox.ts` → `11-sandbox.ts`, `l10-sandbox.test.ts` → `l11-sandbox.test.ts`, and update `src/lessons/index.ts`. Add `tests/lessons/l10-values-elsewhere.test.ts` (write it first, per the tour README). Update the screenshot baselines if a page-wide check covers lesson count or layout.
- Prefix every id with `l10-`. Name no library.

## Task 7: Docs sweep

- spec/appendices/D-common-patterns.md: add a pattern "Values held outside the form" and a pattern "Custom equality" (illustrative syntax, no library name).
- spec/appendices/I-compliance-checklist.md: add an optional "Custom form values" block.
- spec/appendices/K-custom-elements.md: note that `getValues`/`valuesEqual` are properties only.
- docs/FAQ.md: add "Can I use a form library / keep values in state?"
- docs/specification-at-a-glance.md, root README.md, and index.html (API chips around lines 464–469): add the new names.
- Angular and shadcn React reference CONFORMANCE.md files: add "Custom form values (§6, MAY): not supported".

## Suggested order

Spec (Task 1) → conformance (Task 2) → shadcn-vue (Task 3) → consumer (Task 4) → Lit (Task 5) → tour (Task 6) → docs (Task 7). Implementing shadcn-vue before the docs and the tour catches spec mistakes while they're still cheap to fix. Commit after each section.

---

## Verification

Run these in each package folder (pnpm, Node ≥ 22.18):

| Package | Commands |
| --- | --- |
| `src/conformance` | `pnpm typecheck && pnpm test && pnpm coverage:check` (COVERAGE.md regenerated, no drift) |
| `src/reference-implementations/shadcn-vue` | `pnpm typecheck && pnpm lint && pnpm test` (unit + browser + MUST conformance, new suite not skipped), then `pnpm test:conformance:advisory` |
| `src/consumers/shadcn-vue` | `pnpm registry:check && pnpm typecheck && pnpm lint && pnpm test` |
| `src/reference-implementations/lit` | `pnpm typecheck && pnpm test && pnpm test:conformance` |
| `src/tour` | `pnpm typecheck && pnpm lint && pnpm test` |

Manual checks:
- **shadcn-vue playground** (`pnpm dev`): add a tag from code and confirm the container turns dirty and Escape is blocked. Add then remove a tag and confirm it's clean. Type " Ada " over "Ada" and confirm `valuesEqual` keeps it clean. Submit and confirm the logged `data` is the `getValues()` result.
- **Tour** (`pnpm dev`): go through lesson 10's steps on both sides; the typical side loses the tag and the FCS side blocks the close.
- **Additive check:** all existing tests in every package pass unchanged, apart from the deliberate edits to the consumer's VV tests and the sandbox renumbering.
