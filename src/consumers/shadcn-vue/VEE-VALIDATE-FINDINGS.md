# vee-validate + zod findings

What happened when a realistic vee-validate + zod screen, [`NewProjectSheet`](src/screens/NewProjectSheet.vue), was built inside the shadcn-vue `FormContainer`. The screen started as the natural first attempt: shadcn-vue's own `form` components, used as their docs show, with no `<form>` of its own and no workarounds, so every gap was an `it.fails` test in [`tests/component/project.test.ts`](tests/component/project.test.ts) named after its entry. Entries VV-01 to VV-12 describe that first attempt and are kept as the record; VV-13 was found while applying the pattern. VV-14 records the spec feature that replaced part of the glue.

Workarounds marked **verified** were applied to the screen temporarily and checked in Chromium, then removed again.

**Now:** the screen applies the whole pattern in the reference README's [Using a form library](../../reference-implementations/shadcn-vue/README.md#using-a-form-library) section, and that section is a trimmed copy of the screen. Each entry the screen now covers has an **Applied** note naming its passing test. VV-03, VV-05, VV-06, VV-12 and VV-13 are **Resolved** in the specification or the references. VV-01, VV-02, VV-08 and VV-09 are **Resolved** in the reference README, and VV-02 and VV-08 are **Superseded by VV-14**: the screen now passes `form.values` through `getValues`. No `it.fails` test is left. [Corrections to the README pattern](#corrections-to-the-readme-pattern) lists what the README got wrong before the screen ran it.

Versions: `vee-validate` 4.15.1, `@vee-validate/zod` 4.15.1, `zod` 3.25.76, `reka-ui` 2.x, shadcn-vue CLI 2.9.0 (`add form`, generated files unedited).

| ID | Friction | Owner |
| --- | --- | --- |
| [VV-01](#vv-01) | Two value sources: `data` is ignored | Reference docs gap (documented); `data` is `form.values` since VV-14 |
| [VV-02](#vv-02) | shadcn's Checkbox pattern has no `name` | Superseded by [VV-14](#vv-14) |
| [VV-03](#vv-03) | Default notifications name Plan and terms by control name | Reference bug (resolved in all four references) |
| [VV-04](#vv-04) | Every field error is shown twice | Consumer pattern |
| [VV-05](#vv-05) | Notifications go stale while vee-validate revalidates | Spec gap, reference docs gap (resolved) |
| [VV-06](#vv-06) | Browser validation runs before zod | Reference gap (resolved) |
| [VV-07](#vv-07) | Container and vee-validate disagree on dirtiness | Consumer pattern |
| [VV-08](#vv-08) | `setFieldValue` is not seen by dirty tracking | Superseded by [VV-14](#vv-14) |
| [VV-09](#vv-09) | `restart()` keeps vee-validate's values | Reference docs gap (documented) |
| [VV-10](#vv-10) | Focus stays on the submit button after a failed submit | Consumer pattern |
| [VV-11](#vv-11) | `@vee-validate/zod` needs zod 3 | Library mismatch |
| [VV-12](#vv-12) | The footer does not wrap, so four buttons overflow the panel | Reference bug (resolved) |
| [VV-13](#vv-13) | A restart's `change` event writes the old value back into vee-validate | Spec gap (resolved), consumer pattern |
| [VV-14](#vv-14) | Custom form values: the container reads `form.values` | Spec addition (resolved) |

## VV-01

**Two value sources: `data` is ignored.**

- **What I tried:** `:on-submit` calling `form.validate()`, then sending `values` to the server.
- **What happened:** `validate()` types `values` as `Partial<Output>` even when `valid` is true, so it does not type-check against the API. The container's `data` holds strings (`seats: "3"`), has no `terms` (VV-02), and is not what the server takes, so the handler ignores it. Test: *creates the project with vee-validate's typed values*.
- **Workaround used:** `form.handleSubmit(onValid, onInvalid)()` inside `onSubmit`. `onValid` gets fully typed values and its return value becomes the result. `onInvalid`'s return value is discarded, so the invalid result has to be captured in a closure variable. A server field error is passed to `form.setFieldError` as well as returned.
- **Suggested change:** Reference README: a "Using a form library" section with this adapter (about ten lines). No spec change: §6 already lets an implementation that integrates a library pass its values, and the consumer can do the same in its handler.
- **Applied:** as above, with two casts the README had left out (see [corrections](#corrections-to-the-readme-pattern)). Test: *creates the project with vee-validate's typed values*.
- **Resolved:** the reference README's [Using a form library](../../reference-implementations/shadcn-vue/README.md#using-a-form-library) section documents the adapter in its "Submit the library's values" bullet.

## VV-02

**shadcn's Checkbox pattern has no `name`.**

- **What I tried:** shadcn-vue's documented checkbox field, `<Checkbox :model-value="value" @update:model-value="handleChange" />`.
- **What happened:** No `name`, so reka-ui renders no hidden input. `terms` is missing from `data`, and ticking the box does not make the container dirty: tick it, press Escape, and the sheet closes without the guard. Test: *reports a ticked terms checkbox as unsaved (VV-02)*.
- **Workaround used (verified):** `name="terms" value="on"` on the `Checkbox`. `data` then has `terms: "on"` and the container tracks it.
- **Suggested change:** Reference README: every control in a form-library screen still needs a `name`, because the container's dirty tracking and `data` read the DOM. Worth a development warning? The container cannot tell a nameless custom control from decoration, so no.
- **Applied:** `name="terms" value="on"` on the Checkbox. Test: *reports a ticked terms checkbox as unsaved (VV-02)*, which also presses Escape and checks that the sheet stays open and `update:open` is not emitted: the loss that found this entry. With `name` removed, it fails on `isDirty`, and with that assertion also removed, on the still-open check (`expected 'closed' to be 'open'`).
- **Checkbox label:** a named Checkbox's hidden input takes the label of the box beside it in the default notifications. The evidence is the reference test *names a hidden stand-in control by the label of the visible control beside it* in [`submission.test.ts`](../../reference-implementations/shadcn-vue/tests/component/submission.test.ts). The consumer test *names the terms checkbox by its label in the notifications (VV-02)* was removed: the screen replaces the default notifications (VV-04), so it could only fail, and as an `it.fails` test it passed for any failure.
- **Resolved:** the reference README's [Using a form library](../../reference-implementations/shadcn-vue/README.md#using-a-form-library) section documented it in an "A `name` on every control" bullet, including shadcn-vue's Checkbox.
- **Superseded by [VV-14](#vv-14):** the container reads `form.values`, so the Checkbox is back to shadcn's documented field, with no `name`. The test now also checks that it has none.

## VV-03

**Default notifications name Plan and terms by control name.**

- **What I tried:** Submit the empty form with the default notifications.
- **What happened:** The region reads `Billing email: …`, `End date: …`, `Name: …`, **`plan: …`**, `Start date: …`, **`terms: …`**. For `plan`, `form.elements.namedItem('plan')` finds reka-ui's hidden `<select aria-hidden>`, which has no label; the visible `<label for>` points at the trigger button. `terms` has no control at all (VV-02); with the VV-02 workaround it is a hidden input, still unlabelled (verified). The order is vee-validate's error key order (alphabetical here), not form order.
- **Workaround used:** None in the screen. A `#notifications` slot avoids it (VV-04).
- **Owner:** Reference bug. It is not specific to vee-validate: [`SettingsDialog`](src/screens/SettingsDialog.vue)'s `Select` would be named `theme` the same way.
- **Resolved:** in the references, a named control with `aria-hidden="true"` now takes the label of the nearest visible control beside it (reka-ui's hidden `<select>` and checkbox input sit next to the trigger or box that the `<label for>` points at), and field messages follow the order of their fields in the form, with names that have no field last. Reference tests: *names a hidden stand-in control by the label of the visible control beside it*, *lists field messages in the order of their fields, then messages for unknown names*. Consumer test: *lists the notifications in form order, naming the Select by its label (VV-03)*.
- **Applied:** the screen now has a `#notifications` slot (VV-04), so the default notifications no longer render on it, and the two consumer tests of them were removed: *lists the notifications in form order, naming the Select by its label (VV-03)* and *names the terms checkbox by its label in the notifications (VV-02)*. They could only fail on this screen, and as `it.fails` tests they passed for any failure, so they proved nothing. The evidence is now the reference tests in [`submission.test.ts`](../../reference-implementations/shadcn-vue/tests/component/submission.test.ts): *names a hidden stand-in control by the label of the visible control beside it* (the Select, and with `name`, the Checkbox) and *lists field messages in the order of their fields, then messages for unknown names*.

## VV-04

**Every field error is shown twice.**

- **What I tried:** shadcn `FormMessage` under each field, with the default notifications.
- **What happened:** Each zod message appears under its field and again in the notifications region. This is what §6 requires of default notifications, so it is not a bug, but on a seven-field form the region repeats the whole form. Test: *shows zod errors next to their fields without calling the server* (field side).
- **Workaround:** The [`SignUpDialog`](src/screens/SignUpDialog.vue) pattern: a `#notifications` slot that shows only global messages and messages for fields the screen does not show, plus a screen-reader-only "Check the highlighted fields." summary. Not applied, to keep VV-03 and VV-05 visible.
- **Suggested change:** Reference README: point form-library users at that pattern.
- **Applied:** the README's slot: global messages and `blocked` reasons in a `role="alert"` region, otherwise "Check the highlighted fields." for screen readers. Tests: *shows zod errors only under their fields, with a summary for screen readers (VV-04)*, *shows a server field error under its field only, with a summary for screen readers*, *shows a global server message in the notifications*.

## VV-05

**Notifications go stale while vee-validate revalidates.**

- **What I tried:** Submit empty, then type a valid name.
- **What happened:** vee-validate clears the Name message as the user types. `submitResult` keeps `Name: Enter a name.` until the next submission, so the notifications region contradicts the field. Test: *drops a message from the notifications once vee-validate clears it (VV-05)*.
- **Workaround:** The VV-04 slot, which does not repeat field messages.
- **Suggested change:** Spec §6/§7: say that `submitResult` describes the last submission and is not updated by later edits, so consumers with live validation do not repeat field messages in the notifications. Reference README: same note.
- **Applied:** the VV-04 slot. Test: *drops a message from the notifications once vee-validate clears it (VV-05)*. Its first step now waits for the field message instead of the notifications one, which the slot never shows.
- **Resolved:** spec §6, Result Handling, now says that `submitResult` describes the most recent submission, that later value changes do not update it, and that it changes only through the §8 transitions (the next submission, opening, a restart). A note there points consumers with live validation at a `notifications` slot that shows field messages only next to their fields. The reference README's "Field errors once" bullet cites it.

## VV-06

**Browser validation runs before zod.**

- **What I tried:** `Input type="email"` with `z.string().email()`, and an invalid address.
- **What happened:** The browser blocks the submission with its own bubble, so `onSubmit` and zod never run. vee-validate's live message ("Enter a valid email address.") also shows under the field: two validators, two styles, and the notifications region stays empty. Test: *lets zod report an invalid email (VV-06)*. `type="number"` and `type="date"` with no constraints did not interfere.
- **Workaround:** None available on the container: its `<form>` has no `novalidate` and no prop to set it (Lit has the same open question, A-38). A consumer can avoid constraint-bearing input types (`type="text" inputmode="email"`), at the cost of mobile keyboards and autofill hints. Not verified.
- **Suggested change:** Reference code: a prop that sets `novalidate` on the form (for example `nativeValidation: false`). Spec: say whether an implementation may offer it; native validation blocking `onSubmit` is currently implied, not stated.
- **Not closed by the pattern.** The test stayed `it.fails`. With the VV-04 slot, zod's errors no longer appear in the notifications, so the test waits for the "Check the highlighted fields." summary, which appears only once `onSubmit` has run. Checked: with the email input temporarily `type="text"`, the test passed, so browser validation was the only thing blocking it.
- **Resolved:** spec §8, Native Submission, now states that constraint validation runs before the `submit` event, so `onSubmit` is not called for a form the browser finds invalid, and that an implementation MAY offer a way to turn it off, such as `novalidate` on its form (this also answers Lit's A-38). All four references have a `nativeValidation` property, default `true`, that sets `novalidate` when `false`; reference tests: *nativeValidation › lets the browser block an invalid form by default* and *› sets novalidate when false, so onSubmit gets the invalid values*. The screen sets `:native-validation="false"`, keeping `type="email"` for keyboards and autofill, and *lets zod report an invalid email (VV-06)* is now a plain `it`, which also checks zod's message under the field.

## VV-07

**Container and vee-validate disagree on dirtiness.**

- **What I tried:** Type in Name, then clear it; tick and untick the terms box.
- **What happened:** The container compares DOM strings, so `""` → `"Apollo"` → `""` is clean. vee-validate compares with `initialValues`, where Name was `undefined`, so it stays dirty. The checkbox goes `undefined` → `true` → `false`, also dirty. The container's guard is the one that decides closing, so nothing is lost, but any UI built on `meta.dirty` (an "unsaved" badge) disagrees with the guard. Select changes agree. Tests: *agrees with vee-validate after a field is changed back (VV-07)*, *agrees with vee-validate that a Select change is unsaved*.
- **Workaround (verified for text fields):** Give every field an initial value (`''` for text, `false` for the checkbox). Name then agrees. The checkbox case with `terms: false` follows from the same comparison but was not run.
- **Suggested change:** Reference README: give every field an initial value, and use the container's `isDirty`, not `meta.dirty`, for anything about closing.
- **Applied:** `''` for the text and date fields, `false` for terms; `plan` has none (a Select cannot go back to no choice). This needed schema changes the README had not mentioned (see [corrections](#corrections-to-the-readme-pattern)). Test: *agrees with vee-validate after a field is changed back (VV-07)*.

## VV-08

**`setFieldValue` is not seen by dirty tracking.**

- **What I tried:** "Use my account email" calls `form.setFieldValue('email', …)`.
- **What happened:** Vue's `v-model` writes the input without an event, so the container's `isDirty` stays `false`. In a probe, Escape then closed the sheet and the change was lost. Test: *reports an email filled from script as unsaved (VV-08)*.
  "Use the Team template" sets `plan` and `seats` the same way, yet the container does report it, only because reka-ui's hidden `<select>` dispatches `change` and the container then re-reads every value. Test: *reports a template applied from script as unsaved, through the Select*. That is luck, not a pattern.
- **Workaround (verified):** After `await nextTick()`, dispatch `new Event('input', { bubbles: true })` on the container's form (`document.getElementById(formId)`). §8 already asks consumers to do this. `resetDirtyBaseline()` is the wrong tool: it would make the change the new baseline.
- **Suggested change:** Reference README: show this with vee-validate. Reference code or spec: an action such as `notifyValueChange()` would be easier to find than a synthetic event; §8 already counts "a value change made through the implementation's API", and the reference has no such API.
- **Applied:** both script buttons dispatch the event, "Use the Team template" too, so it no longer relies on the Select. Tests: *reports an email filled from script as unsaved (VV-08)*, *reports a template applied from script as unsaved*. The VV-08 test also presses Escape and checks that the sheet stays open and `update:open` is not emitted. Without the `input` event, it fails on `isDirty`, and with that assertion also removed, on the still-open check (`expected 'closed' to be 'open'`).
- **Resolved:** the reference README's [Using a form library](../../reference-implementations/shadcn-vue/README.md#using-a-form-library) section documented the `input` event in a "Script changes" bullet. The optional spec addition, a value-change action, was not taken at first.
- **Superseded by [VV-14](#vv-14):** the spec now has `notifyValueChange()`, and the reference watches the reactive `form.values`, so `setFieldValue` and `setValues` are seen with no event. Both buttons only set the values. The VV-08 test is unchanged and still presses Escape after the change from code.

## VV-09

**`restart()` keeps vee-validate's values.**

- **What I tried:** Type a name, then "Start over" (the `restart` slot action).
- **What happened:** The container re-creates the content and clears its messages, but the values live in the screen's `useForm`, so the new content renders with `Zed` again. The baseline is captured with `Zed`, so the container is clean while vee-validate is dirty, and the user's edit survives "Start over". Test: *discards vee-validate values on Start over (VV-09)*.
- **Workaround (verified):** Call `form.resetForm()` before `restart()`. Both are clean afterwards and the field is empty. A restart caused by a `formKey` change needs the same reset in a watcher on the key; not tested.
- **Owner:** Reference docs gap. §8 (Values Between Openings) already says consumers that hold values SHOULD reset them before a restart; nothing in the README shows it for a library-held form.
- **Suggested change:** Reference README: the reset-then-restart pattern. Consider a `restart` event, so a consumer can reset held values for restarts it did not start itself.
- **Applied:** `form.resetForm(); restart()` on "Start over", and the screen takes a `form-key` prop that it passes on and watches. The `formKey` watcher needs `flush: 'post'` (VV-13). Tests: *discards vee-validate values on Start over (VV-09)*, *discards vee-validate values when the form key changes (VV-09)*.
- **Resolved:** the reference README's [Using a form library](../../reference-implementations/shadcn-vue/README.md#using-a-form-library) section documents the reset in its "Openings and restarts" bullet, with `flush: 'post'` for the `formKey` watcher.

## VV-10

**Focus stays on the submit button after a failed submit.**

- **What happened:** After a zod or server error, focus stays on "Create project". Neither the container nor vee-validate moves it. The default notifications region is a live region, so §6's announcement requirement is met; a consumer with a custom slot that shows no messages would need its own summary or to move focus.
- **Owner:** Consumer pattern; no test. vee-validate's `onInvalid` gets the errors, so focusing the first invalid field is a few lines in the screen.
- **Applied, in part:** the VV-04 slot announces "Check the highlighted fields." when there are only field errors. Focus is still not moved.

## VV-11

**`@vee-validate/zod` needs zod 3.**

- `@vee-validate/zod` 4.15.1 declares `zod: ^3.24.0`, while zod 4 is current. vee-validate 4.15 also takes a Standard Schema directly, which would allow zod 4 without the adapter; not tried. No container impact.

## VV-12

**The footer does not wrap, so four buttons overflow the panel.** Found by hand in the browser, not by a test. It is not specific to vee-validate.

- **What I tried:** Discard, Start over, Cancel and Create project in the `#footer` slot of a `position="right"` panel.
- **What happened:** The footer region is `flex justify-end gap-2` with no wrapping, so the row is wider than the panel and "Discard" (`mr-auto`) starts about 34px to the left of the panel, over the overlay. Nothing clips it or warns about it.
- **Workaround used:** "Start over" moved into the content, next to "Use the Team template", which leaves three footer buttons. Test: *keeps every footer button inside the panel*. It failed with four buttons (`Discard: expected 861.59 to be ≥ 896`) and passes with three.
- **Suggested change:** Reference code: `flex-wrap` on the footer region, so extra buttons go onto a second row instead of off the panel. Check the bottom sheet on narrow viewports as well, where the width is the same problem in a smaller space.
- **Resolved:** in the references, the footer region of shadcn-vue and shadcn (React), inside and outside the form, is now `flex flex-wrap justify-end gap-2`, and Lit's default footer wraps too. Angular's footer already had `flex-wrap: wrap`. Reference tests, four `Button`s in a 280px right panel, check every button's left and right edges against the panel's: *the footer region › wraps its buttons instead of letting them overflow a narrow panel (VV-12)* in shadcn-vue's `slots.test.ts` and shadcn's `form-library.test.tsx`, and *the footer region (VV-12)* in Lit's `form-library.test.ts`. Each failed before the fix (`Discard changes: left edge`). Angular's *the footer region (VV-12) › wraps its buttons instead of letting them overflow a narrow panel* in `form-library.spec.ts` guards the wrap it already had: without `flex-wrap: wrap` it fails the same way. The wrap is width-based, so it covers the bottom sheet too. The screen keeps "Start over" in the content, beside "Use the Team template", and *keeps every footer button inside the panel* still passes.

## VV-13

**A restart's `change` event writes the old value back into vee-validate.** Found while adding the `formKey` reset of VV-09.

- **What I tried:** Type in Name without leaving the field, then change `formKey`, with `form.resetForm()` in a plain watcher on the key.
- **What happened:** The reset ran, then Name was back to the typed value in vee-validate and on screen. When the container re-creates its content, the field that still has focus, with an edit not yet committed, fires its pending `change` event as it is removed. shadcn's `componentField` passes `onChange` to vee-validate, which takes the old field's value. "Start over" is not affected: activating the button commits the edit first. A `restart()` called from script while a field has focus would be.
- **Workaround used:** `{ flush: 'post' }` on the `formKey` watcher, so the reset runs after the old content is removed. Test: *discards vee-validate values when the form key changes (VV-09)*, which keeps focus in Name.
- **The container itself is not affected.** Reference tests in [`dirty.test.ts`](../../reference-implementations/shadcn-vue/tests/component/dirty.test.ts), *after a formKey change, with a focused field that has an uncommitted edit › is clean, reports nothing dirty and shows the initial value* and the same for *after restart()*, use a plain input with no form library. They type without blurring, restart, and check that the `change` event did fire, that the field shows its initial value, that `isDirty` is `false`, and that `dirtyChange` reported nothing dirty afterwards. Both pass. A probe (not kept) showed that the event fires while the field is still in the container's `<form>`, so the container receives it and still ends clean. The tests are kept as regression tests.
- **Suggested change:** Spec §8, transition #14, matching the sentence in §10.1 (Position Changes): "Events that a restart itself causes, such as a `change` from a focused field as it is removed, are not value changes." The reference already behaves this way. Reference README: the `flush: 'post'` advice is in "Using a form library".
- **Resolved:** spec §8, after the transition table: "Implementations MUST NOT treat events that a restart itself causes, such as a `change` event from a focused field as it is removed, as value changes (Dirty Tracking)." The conformance suite tests it under `FCS-8-restart-values`: *events the restart causes are not value changes, a formKey change* and *…, restart()* type into a focused field without blurring, restart, and check that `isDirty` is `false`, that only `onDirtyChange(false)` follows the restart, and that the field shows its initial value. All four references pass. The consumer still needs `flush: 'post'`: vee-validate, not the container, receives the stale value.

## VV-14

**Custom form values: the container reads `form.values`.** A spec addition (§6, Custom Form Values; MAY), made because VV-02, VV-07, VV-08 and VV-09 all came from one fact: the container read the DOM while vee-validate held the values.

- **What changed in the spec:** an optional `getValues` property gives the container a value source. Its result is the submit `data`, the dirty baseline (kept as a copy), and what every comparison uses. A `valuesEqual` property can replace the comparison, and a `notifyValueChange()` action reports a change made through code. The built-in comparison of supplied values treats a key that holds `undefined` like a missing key, the VV-07 class of mismatch. The shadcn-vue reference also watches reactive values, which the spec allows.
- **What the screen does now:** `:get-values="() => form.values"`. Test: the whole of [`project.test.ts`](tests/component/project.test.ts) (23 tests) passes unchanged in behaviour.
- **Glue removed from [`NewProjectSheet.vue`](src/screens/NewProjectSheet.vue)** (26 lines removed, 13 added, comments included):
  - `name="terms" value="on"` on the Checkbox, which is shadcn's documented field again (VV-02);
  - the `notifyValueChange()` helper that dispatched an `input` event on the form after `nextTick()`, and its two calls in "Use my account email" and "Use the Team template", which are now plain functions (VV-08);
  - the `nextTick` import.
- **Watched failing first:** with the glue removed and no `getValues`, *reports a ticked terms checkbox as unsaved (VV-02)* and *reports an email filled from script as unsaved (VV-08)* failed; adding `:get-values` made both pass.
- **What stays:** the `handleSubmit` adapter (VV-01): `data` is now `form.values`, but those are unparsed, so the server still gets zod's output. Initial values (VV-07): a cleared field is `''`, not `undefined`. `resetForm()` on opening and before a restart, with `flush: 'post'` on the `formKey` watcher (VV-09, VV-13): the container cannot reset values it does not own. The `#notifications` slot (VV-04, VV-05) and `:native-validation="false"` (VV-06).

## Corrections to the README pattern

Running the README pattern as a whole in the screen found these. The README now follows the screen.

- **`handleSubmit`'s invalid callback.** `errors` is `Partial<Record<Path, string>>`, which is not assignable to `fields: Record<string, string>`. It holds only the fields that failed, so the README now casts it.
- **`setFieldError` with a server field name.** It takes a field path of the typed form, not a `string`, so `Object.entries(…)` keys need a cast. The README's call did not compile.
- **Initial values and zod.** With `''` initial values, zod's `required_error` never fires, so "Enter a name." became "Use at least 3 characters." and an empty email "Enter a valid email address.". Required text fields need `.min(1, …)`. `z.literal(true)` does not accept `false` as an initial value; `z.boolean().refine((accepted): accepted is true => accepted, …)` does and still gives `true`. A Select cannot take `''` against `z.enum`, and needs no initial value anyway. The README said "every field"; it now says every field the user can change back.
- **The `formKey` watcher.** It needs `{ flush: 'post' }`; see VV-13.
- **`setValues`.** The README listed it with `setFieldValue` but showed only the latter. The screen dispatched the event after both, until VV-14 made the event unnecessary.

## What worked without friction

- `FormField` inside the container's teleported content finds the screen's `useForm`: Teleport keeps `inject`.
- No development warnings: no nested `<form>`, no stray controls.
- The submission lock covers the reka-ui `Select` trigger and `Checkbox` (both inside the `inert` content). Test: *locks the Select and the Checkbox during submission*.
- Escape in an open `Select` list closes only the list. Test: *closes only the open Select list on Escape*.
- Reopening after "Discard" is clean on both sides, with `resetForm()` in a watcher on `open`. Test: *starts clean after Discard and reopening*.
- Initial focus goes to Name; Enter in a text field submits; a cross-field `refine` shows under End date; a server field error mapped with `setFieldError` shows under its field.
- axe finds nothing after a failed submission. (shadcn's `FormControl` points `aria-describedby` at a `FormDescription` id that this screen does not render; axe does not flag it.)

## Verdict

A vee-validate + zod app can use the container as is. It does not need a form-library integration in the reference. With `:get-values="() => form.values"` (VV-14) it needs five pieces of glue, which the reference README's "Using a form library" section documents:

1. a `handleSubmit` adapter in `onSubmit` (VV-01);
2. an initial value for every field (VV-07);
3. a `#notifications` slot that shows only global messages (VV-03, VV-04, VV-05);
4. `resetForm()` before `restart()` and on each opening (VV-09);
5. `:native-validation="false"`, so that zod, not the browser, validates (VV-06).

Before VV-14 there were seven: a `name` on every control (VV-02) and an `input` event after changes from code (VV-08) are no longer needed.

Proposed follow-ups, by owner:

- **Reference README:** a "Using a form library" section covering items 1–5 and `getValues`. Done, and proven by the screen, which applies all of them; the README was corrected where it did not run (see above).
- **Reference code, done:** field labels for hidden native controls and field messages in form order (VV-03), in all four references; a `nativeValidation` property (VV-06); a footer that wraps (VV-12).
- **Spec, done:** `submitResult` describes the last submission (VV-05); constraint validation runs before `submit`, and implementations MAY turn it off (VV-06); events a restart itself causes are not value changes (VV-13).
- **Spec, done (optional feature):** custom form values, with a value-change action (VV-14, replacing VV-02 and VV-08).
- **Not taken, optional:** a `restart` event (VV-09). The documented pattern covers it, so it is not a gap.

No gaps remain: every entry is applied in the screen, resolved in the specification, or fixed in the references, and the screen's tests all pass with no `it.fails`.
