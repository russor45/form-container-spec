# Consumer conformance

Statement of conformance to [Form Container Specification](../../../spec/specification.md) **v0.9.0** for the consumer class (§1.2). Requirements addressed to implementations are covered by the [reference's statement](../../reference-implementations/shadcn-vue/CONFORMANCE.md).

Each row names a test file under `tests/` and test titles in it. A title with `%s` is parameterized.

| § | Level | Requirement | Test |
| --- | --- | --- | --- |
| 6 | MUST | A `notifications` slot, with the fields, presents every message as text | `component/signup.test.ts` — "shows a mismatch next to the confirm field", "shows a server error for a field next to that field", "shows global messages in the notifications region", "shows a message for %s" |
| 6 | SHOULD | With a custom `notifications` slot, tell assistive technologies when a submission fails or is blocked | `component/signup.test.ts` — "announces that fields need attention when no other message does", "shows global messages in the notifications region", "shows a message for %s" |
| 6 | SHOULD | Catch your own exceptions and return specific messages | `unit/submit.test.ts` — "maps an ApiError on a field to a field message", "maps an unknown failure to a connection message without its text"; `component/settings.test.ts` — "shows a server failure as text" |
| 8 | SHOULD | Reset values you hold before the next opening | `component/record.test.ts` — "starts from the server values on every opening, not the draft" |
| 8 | SHOULD | Change values from script through the API or events | `component/record.test.ts` — "is clean again once an edit is changed back to the loaded value". User edits reach the form as input events; the only script change, loading a record, is followed by `resetDirtyBaseline()`. In `NewProjectSheet`, changes from code go to vee-validate's reactive `form.values`, which the container reads through `getValues` and watches: `component/project.test.ts` — "reports an email filled from script as unsaved (VV-08)", "reports a template applied from script as unsaved". |
| 6 | SHOULD | `getValues` returns plain data cheaply and synchronously | `NewProjectSheet` returns `form.values`, vee-validate's own reactive object, with no work: `component/project.test.ts` — "reports a ticked terms checkbox as unsaved (VV-02)" |
| 8 | SHOULD | Call `resetDirtyBaseline()` after setting values in an open container | `component/record.test.ts` — "is clean again once an edit is changed back to the loaded value" |
| 8 | MUST | With `preventCloseWhenDirty`, provide a keyboard-operable control that discards and closes | `component/profile.test.ts` — "discards changes with the keyboard alone" |
| 8 | MUST | Every promise returned by `onSubmit` settles | `unit/submit.test.ts` — "returns a timeout error when the work does not settle"; `component/signup.test.ts` — "becomes usable again with a message when the server hangs" |
| 8.1 | MUST | Controls that contribute to the submit data are in the content slot | The implementation warns about a named field outside the content slot, and the test setup fails a test that leaves a warning unclaimed (see Development warnings). |
| 8.1 | SHOULD | Titles describe the form | `component/settings.test.ts` — "is a dialog named by its own single heading"; `component/profile.test.ts` — "keeps unsaved changes when %s is used"; `component/signup.test.ts` — "is a dialog named Create account"; `component/record.test.ts` — "is a form landmark named Edit record" |
| 8.1 | MUST | A `header` slot renders exactly one heading with `titleId` | `component/settings.test.ts` — "is a dialog named by its own single heading" |
| 8.1 | SHOULD | A header close control calls `requestClose('close-button')` | `component/settings.test.ts` — "%s asks to close with reason %s" |
| 8.1 | SHOULD | A footer cancel button is `type="button"` and calls `requestClose('cancel')` | `component/settings.test.ts` — "%s asks to close with reason %s"; `component/profile.test.ts` — "closes on Cancel when nothing changed" |
| 8.1 | MUST | Submit buttons in an outside footer set `form={formId}` | `component/settings.test.ts` — "saves through the footer button outside the form" |

`SignUpDialog` and `RecordEditor` use the default footer, so the footer rules do not apply to them.

## Development warnings

The test setup fails any test that logs a console warning or error it does not claim. The implementation warns in development about several consumer mistakes (not exactly one titled heading, an outside-footer submit button without `form={formId}`, a nested `<form>`, a named field outside the content slot), so those mistakes fail the tests of the screen that makes them.
