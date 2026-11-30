# Conformance

Statement of conformance to [Form Container Specification](../../../spec/specification.md) **v0.2.0** for the implementation class (§1.2). Requirements addressed to consumers are not listed.

Each row names a test file under `tests/` and a test title in it. A title with `%s` or `%o` is parameterized.

## MUST and MUST NOT requirements

### §3, §5 Positions

| Requirement | Test |
| --- | --- |
| One `position` property determines placement and behavior | `component/semantics.test.ts` — "anchors %s accordingly" |
| All six positions are supported and mapped to their pattern | `component/semantics.test.ts` — "§10 renders %s as a modal dialog labelled by its title", "renders inline in the document flow without dialog semantics" |
| Other values are rejected or ignored | `component/semantics.test.ts` — "ignores a value outside the six positions and warns", "keeps the last valid position when given an invalid one"; `unit/positions.test.ts` — "rejects %s" |
| `mobilePosition` configures the mobile viewport | `component/responsive.test.ts` — "uses mobilePosition when given", "treats widths below 768 as mobile and 768 as desktop" |

### §6 Submission

| Requirement | Test |
| --- | --- |
| `data` matches `new FormData(form)` without a submitter | `component/submission.test.ts` — "shapes data by the number of entries per name, without button values", "passes files"; `unit/formValues.test.ts` — "gives repeated names as an array in entry order" |
| Outcomes are interpreted as in Result Handling | `unit/machine.test.ts` — "treats undefined as success", "#8 sets the result, recaptures after render, then requests close with success", "#9 recaptures without requesting close when closeOnSuccess is false", "#10 stays open and dirty for %o" |
| Exceptions and rejections become an `error` result | `unit/machine.test.ts` — "turns a synchronous throw into the generic error without the exception text", "turns a rejection into the generic error" |
| The result is exposed as `submitResult` | `component/submission.test.ts` — "gives submitResult to a notifications slot in place of the default" |
| Default notifications render every message, identified with its field | `component/submission.test.ts` — "renders every error message as text, identified with its field", "renders the blocked reason" |
| `retry` is never called automatically; the retry control calls it | `component/submission.test.ts` — "calls retry only when its button is activated" |

Form-library values (§6, Submit Data) do not apply: no form library is integrated.

### §7 State and actions

| Requirement | Test |
| --- | --- |
| State is exposed to the consumer | `component/api.test.ts` — "exposes state and actions on the component instance", "injects the context into nested components" |
| State and actions are available to slots | `component/api.test.ts` — "provides state, ids and actions to every slot", "lets slots reset the baseline" |
| `requestClose` and `resetDirtyBaseline` are exposed | `component/api.test.ts` — "exposes state and actions on the component instance"; `component/close.test.ts` — "provides requestClose to slots, subject to the same guards" |

### §8 Lifecycle

| Requirement | Test |
| --- | --- |
| The container never changes its own visibility | `component/close.test.ts` — "reports reason %s and leaves visibility to the consumer" |
| `open=false` closes without evaluating guards | `component/close.test.ts` — "lets the consumer discard a guarded form by setting open to false"; `unit/machine.test.ts` — "#11 closes from %s without guards" |
| `onOpenChange(true)` is never called | `component/api.test.ts` — "works with v-model:open and never emits true" |
| Outside interaction uses reason `outside` | `component/close.test.ts` — "reports reason %s and leaves visibility to the consumer" |
| DOM-held values do not carry into a later opening | `component/dirty.test.ts` — "discards DOM-held values between openings and re-applies consumer state"; `component/close.test.ts` — "#13 reopening mid-close discards values, keeps focus inside and skips closeComplete" |
| `isDirty` updates synchronously on observable changes | `component/dirty.test.ts` — "updates isDirty synchronously on input and back on revert", "sees events that consumer handlers stop from propagating" |
| `reset` is evaluated in a later task | `component/dirty.test.ts` — "updates after a reset has been applied", "stays dirty when a reset is cancelled" |
| Values are compared by value | `unit/formValues.test.ts` — "treats files with the same name, size, type and last-modified time as equal", "treats any two empty file selections as equal", "compares the order of entries with the same name" |
| The success recapture includes pending consumer changes, and is skipped after leaving `idle` | `component/submission.test.ts` — "stays open and clean when closeOnSuccess is false, including values the consumer changed"; `unit/machine.test.ts` — "skips the deferred capture and success call when %s first" |
| `resetDirtyBaseline` includes pending changes and is ignored in `submitting`, `closing`, `closed` | `component/dirty.test.ts` — "resetDirtyBaseline includes values set just before the call"; `unit/machine.test.ts` — "is ignored while submitting", "is ignored in closing and closed" |
| `onDirtyChange` never repeats the last value; cancellation on recapture and closing | `unit/dirtyNotifier.test.ts` — "never repeats the last notified value, which starts as false", "on recapture notifies false immediately if true was last notified"; `unit/machine.test.ts` — "cancels a pending notification on entering closing" |
| Native submission is cancelled in every state | `component/submission.test.ts` — "submits once from %s and cancels the native submission", "cancels and ignores submits while submitting, confirming and closing" |
| Submits are ignored in `submitting`, `confirmingClose`, `closing` | `unit/machine.test.ts` — "is ignored in %s" |
| Close requests are rejected in `submitting` and `confirmingClose` | `component/close.test.ts` — "rejects requests while submitting", "rejects further requests while confirming, then honours the answer" |
| Rejected Escape and outside requests do not dismiss | `component/close.test.ts` — "cancels the default action of Escape (guarded: %s)", "preventCloseWhenDirty rejects %s and keeps the dialog visibly open" |
| A late `onCloseStart` answer is ignored | `component/close.test.ts` — "ignores an answer that arrives after the consumer closed the container"; `unit/machine.test.ts` — "ignores a stale answer while a newer request is being confirmed" |
| Edits are prevented while submitting, and possible again afterwards | `component/focus.test.ts` — "makes the %s content inert without changing data or isDirty" |
| Preventing edits changes neither the data nor `isDirty` | `component/focus.test.ts` — "makes the %s content inert without changing data or isDirty" |
| A positioned container keeps focus while locked | `component/focus.test.ts` — "keeps focus in the container and restores it on return to idle", "leaves focus on the submit button, which stays focusable" |
| Only the current submission has an effect | `unit/machine.test.ts` — "reopening via %s discards the submission", "a discarded settlement does not end the next submission"; `component/close.test.ts` — "a late settlement only clears isSubmitting" |
| A settlement never throws, even after unmount | `component/close.test.ts` — "a %s after unmount is harmless"; `unit/machine.test.ts` — "does not throw when a callback throws during settlement" |

### §8.1 Regions

| Requirement | Test |
| --- | --- |
| Region order for both footer placements | `component/semantics.test.ts` — "orders header, form (content, notifications, footer) inside the form by default", "places the footer after the form when footerPlacement is outsideForm" |
| One form with a document-unique `id` | `component/semantics.test.ts` — "%s renders exactly one form with a unique id", "gives two containers different ids"; `unit/ids.test.ts` — "suffixes an id already held by a live container in the same document" |
| Regions are not landmarks; no `contentinfo` | `component/semantics.test.ts` — "%s exposes no landmark for any region" |
| The positioned form has no accessible name | `component/semantics.test.ts` — "does not name the form inside a positioned container" |
| A default header with a non-empty, configurable title | `component/semantics.test.ts` — "renders a default h2 title \"Form\"", "falls back to the labels title, also for a blank title" |
| The title is a native heading; no heading role on the region | `component/semantics.test.ts` — "honours titleLevel", "%s exposes no landmark for any region" |
| A unique `titleId` on the title, referenced by `aria-labelledby` | `component/semantics.test.ts` — "§10 renders %s as a modal dialog labelled by its title", "exposes the inline form as a named form landmark without role or aria-label" |
| `titleId` is provided to the header slot; a title component is offered | `component/semantics.test.ts` — "labels the container through a custom header using titleId", "offers title and description components for custom headers" |
| The notifications region always exists and is a polite live region | `component/submission.test.ts` — "has an always present polite live region" |
| A default footer with a submit and a non-submitting cancel button | `component/semantics.test.ts` — "renders exactly a cancel and a save button, in DOM and visual order"; `component/close.test.ts` — "reports reason %s and leaves visibility to the consumer" |
| Defaults stand in for absent slots only, not for supplied slots that render nothing | `component/slots.test.ts` — "shows no default header", "shows no default notifications", "shows no default footer" |
| Labels are non-empty | `component/semantics.test.ts` — "uses configured labels and never an empty one" |
| Visual order matches DOM order | `component/semantics.test.ts` — "renders exactly a cancel and a save button, in DOM and visual order", "keeps the visual order on a narrow viewport" |
| Footer placement, `form={formId}`, and `formId` for the footer slot | `component/semantics.test.ts` — "links the save button to the form only when the footer is outside it", "passes formId to a custom footer" |
| Regions are not in the tab sequence | `component/semantics.test.ts` — "%s keeps regions out of the tab sequence" |
| Opening a positioned container moves focus inside, to the container if nothing else | `component/focus.test.ts` — "moves focus inside when mounted open", "falls back to the container element" |

### §10, §10.1, §11

| Requirement | Test |
| --- | --- |
| Overlay positions are modal dialogs: role, `aria-modal`, focus trap, inert page, Escape | `component/semantics.test.ts` — "§10 renders %s as a modal dialog labelled by its title"; `component/focus.test.ts` — "traps focus within a positioned container", "makes the page behind a positioned container inert to interaction and assistive technology"; `component/close.test.ts` — "closes on %s once the consumer applies it" |
| Exactly one form; state exposed | covered under §8.1 and §7 |
| The state machine applies identically to all positions | `component/lifecycle.test.ts` — "%s runs open → dirty → guarded cancel → submit → success close → reopen" |
| The breakpoint transition preserves state, fires nothing and keeps focus | `component/responsive.test.ts` — "moves the surface without remounting, losing state, or firing callbacks", "preserves isSubmitting and submitResult" |
| Slot data is provided | `component/api.test.ts` — "provides state, ids and actions to every slot" |

## SHOULD requirements

All SHOULD requirements addressed to implementations are followed, with the qualifications below.

## Deviations

| Topic | Behavior | Reason |
| --- | --- | --- |
| `lazy=false` (§4, Default Values) | Content is rendered only while the container is open or closing, whatever `lazy` is. `lazy=true` therefore behaves as §9 recommends, and `lazy=false` does not render content at mount. | Mounting modal dialog content while closed would hide the rest of the page from assistive technologies. An inline container with `open=false` is removed from the document (§8). |
| Restoring focus after a submission (§8, Editing During Submission) | Focus is restored only if it is still on the container or the document body. | If the user has moved focus elsewhere meanwhile, taking it back would be disruptive. |

## Interpretations

- **`onDirtyChange` across openings.** The baseline capture at opening counts as a recapture (§8, Dirty Tracking). A consumer that closed a dirty container receives `false` when it next opens.
- **Dirty tracking before the first capture.** `isDirty` is `false` until the content of the opening has rendered. Content that renders later, such as an async component, needs `resetDirtyBaseline()`.
- **Unknown `onSubmit` results.** A value that is neither `undefined` nor a `SubmitResult` is treated as success, with a development warning.
- **Changing `position` between `inline` and a positioned value while open** remounts the form and loses its DOM-held values. This is a change by the consumer, not a breakpoint transition, and is warned about in development. Breakpoint transitions never cross that boundary (§5).
- **Toggling `open` off and on within one tick** is not observed, because Vue applies only the final value.

## Not implemented (optional)

- Non-blocking rendering of edge-anchored positions (§10, MAY). They are overlays.
- Form-library integration (§6, MAY).
- A choice of initial focus target other than `autofocus` (§8.1, MAY).
