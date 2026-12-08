# Conformance

Statement of conformance to [Form Container Specification](../../../spec/specification.md) **v0.9.0** for the implementation class (§1.2). Requirements addressed to consumers are not listed.

Each row names a test file under `tests/` and a test title in it. A title with `%s` or `%o` is parameterized.

## MUST and MUST NOT requirements

### §3, §5 Positions

| Requirement | Test |
| --- | --- |
| One `position` property determines placement and behavior | `component/semantics.test.ts` — "anchors %s accordingly" |
| All six positions are supported and mapped to their pattern | `component/semantics.test.ts` — "§10 renders %s as a modal dialog labelled by its title", "renders inline in the document flow without dialog semantics" |
| Other values are rejected or ignored; an ignored one keeps the last valid position, else `center` | `component/semantics.test.ts` — "ignores a value outside the six positions and warns", "keeps the last valid position when given an invalid one"; `unit/positions.test.ts` — "rejects %s" |
| An invalid `mobilePosition` is treated as not given | conformance suite, `FCS-3-invalid-mobile-position` |
| `mobilePosition` configures the mobile viewport | `component/responsive.test.ts` — "uses mobilePosition when given", "treats widths below 768 as mobile and 768 as desktop" |

### §6 Submission

| Requirement | Test |
| --- | --- |
| `data` matches `new FormData(form)` without a submitter | `component/submission.test.ts` — "shapes data by the number of entries per name, without button values", "passes files"; `unit/formValues.test.ts` — "gives repeated names as an array in entry order" |
| Outcomes are interpreted as in Result Handling | `unit/machine.test.ts` — "treats undefined as success", "treats null as success without a warning", "treats %o as the generic error and warns", "normalizes a missing errors object", "#8 sets the result, recaptures after render, then requests close with success", "#9 recaptures without requesting close when closeOnSuccess is false", "#10 stays open and dirty for %o" |
| Exceptions and rejections become an `error` result | `unit/machine.test.ts` — "turns a synchronous throw into the generic error without the exception text", "turns a rejection into the generic error" |
| The result is exposed as `submitResult` | `component/submission.test.ts` — "gives submitResult to a notifications slot in place of the default" |
| Default notifications render every message, identified with its field | `component/submission.test.ts` — "renders every error message as text, identified with its field", "names a hidden stand-in control by the label of the visible control beside it", "lists field messages in the order of their fields, then messages for unknown names", "renders the blocked reason" |
| Nothing resubmits automatically; the retry control submits again | `component/submission.test.ts` — "submits again from the retry button and keeps focus, %s" |

| Custom form values (§6, MAY): `data` is the `getValues` result | `component/values.test.ts` — "submits the getValues result as data"; `unit/machine.test.ts` — "builds the submit data from a submit read" |
| Custom form values: the baseline is a copy | `unit/formValues.test.ts` — "copies plain objects and arrays recursively", "unwraps reactive proxies and refs" |
| Custom form values: a throwing `getValues` | `unit/machine.test.ts` — "settles as a thrown error when reading the submit data throws", "keeps isDirty when reading the values throws", "keeps the baseline when a capture throws"; `component/values.test.ts` — "keeps the baseline from a getValues that throws" |
| Custom form values: the source in effect at a capture stays until the next | `useFormContainer.ts` keeps the source chosen at each baseline capture; `unit/machine.test.ts` — "reads a baseline on capture and current values on a change", "recaptures with a baseline read after success and on resetDirtyBaseline" |
| Custom form values: guard, recapture, restart and inactivity use the supplied values | `component/values.test.ts` — "blocks Escape after a change made by code", "recaptures the supplied values after success", "ignores the reset a restart makes, and captures the new record", "does not count a re-render with an equal value as activity" |

### §7 State and actions

| Requirement | Test |
| --- | --- |
| State is exposed to the consumer | `component/api.test.ts` — "exposes state and actions on the component instance", "injects the context into nested components" |
| State and actions are available to slots | `component/api.test.ts` — "provides state, ids and actions to every slot", "lets slots reset the baseline" |
| `requestClose` and `resetDirtyBaseline` are exposed | `component/api.test.ts` — "exposes state and actions on the component instance"; `component/close.test.ts` — "provides requestClose to slots, subject to the same guards" |
| `notifyValueChange` is exposed and is an observable value change | `component/values.test.ts` — "takes a change reported through notifyValueChange"; `unit/machine.test.ts` — "notifyValueChange is an observable value change", "notifyValueChange has no effect once closed" |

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
| Supplied values are compared by value; an `undefined` key equals a missing one | `unit/formValues.test.ts` — "compares dates by time value", "compares arrays element by element, in order", "compares plain objects by own enumerable keys", "treats an undefined key as missing", "compares anything else by identity" |
| `valuesEqual` replaces the comparison; a throw counts as not equal | `component/values.test.ts` — "a valuesEqual that ignores surrounding spaces keeps the form clean"; `unit/machine.test.ts` — "compares the baseline and the current values through compareValues", "treats a throwing comparison as not equal and reports it" |
| Changes to reactive supplied values are detected (MAY) | `component/values.test.ts` — "detects a change in reactive values without notifyValueChange" |
| The success recapture includes pending consumer changes, and is skipped after leaving `idle` | `component/submission.test.ts` — "stays open and clean when closeOnSuccess is false, including values the consumer changed"; `unit/machine.test.ts` — "skips the deferred capture and success call when %s first" |
| `resetDirtyBaseline` includes pending changes and is ignored in `submitting`, `closing`, `closed` | `component/dirty.test.ts` — "resetDirtyBaseline includes values set just before the call"; `unit/machine.test.ts` — "is ignored while submitting", "is ignored in closing and closed" |
| `onDirtyChange` never repeats the last value; cancellation on recapture and closing | `unit/dirtyNotifier.test.ts` — "never repeats the last notified value, which starts as false", "on recapture notifies false immediately if true was last notified"; `unit/machine.test.ts` — "cancels a pending notification on entering closing" |
| Native submission is cancelled in every state | `component/submission.test.ts` — "submits once from %s and cancels the native submission", "cancels and ignores submits while submitting, confirming and closing" |
| Submits are ignored in `submitting`, `confirmingClose`, `closing` | `unit/machine.test.ts` — "is ignored in %s" |
| Close requests are rejected in `submitting` and `confirmingClose` | `component/close.test.ts` — "rejects requests while submitting", "rejects further requests while confirming, then honours the answer" |
| Rejected Escape and outside requests do not dismiss | `component/close.test.ts` — "cancels the default action of Escape (guarded: %s)", "preventCloseWhenDirty rejects %s and keeps the dialog visibly open" |
| Escape while composing, repeating or handled by content is not a close request | `component/escape-handled.test.ts` — "ignores %s, and takes the next plain press", "ignores a press the content handled with %s", "ignores a press from an open popover, and takes one from outside it" |
| Opening reports `false` at once if `true` was last reported | conformance suite, `FCS-8-dirty-notify-reopen` |
| Dirty inactivity runs only while enabled, restarts on each value change, and stops on becoming clean, leaving `idle` and unmounting | conformance suite, `FCS-8-inactivity-*`; `unit/machine.test.ts` — "stops when the form becomes clean", "stops while submitting, even if a value changes"; `component/dirty.test.ts` — "runs the inactivity timer only while there is a dirtyInactivity listener", "calls a @dirty-inactivity listener bound in a template" |
| An `onCloseStart` answer applies only to the call that started the current confirmation | `component/close.test.ts` — "ignores an answer that arrives after the consumer closed the container"; `unit/machine.test.ts` — "ignores a stale answer while a newer request is being confirmed" |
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
| A consumer position change while open, including to or from `inline`, preserves values, state and focus | `component/position-change.test.ts` — "keeps the same form elements, their values and focus, both ways", "does not return focus to the opener while the container stays open" |
| Slot data is provided | `component/api.test.ts` — "provides state, ids and actions to every slot" |

## Manual requirements

| ID | Attestation |
| --- | --- |
| `FCS-4-default-lazy` | `lazy` defaults to `false`. Content is rendered only while the container is open or closing, which §9 permits for either value. |
| `FCS-7-react-to-changes` | State is exposed as computed refs and reactive slot props. |
| `FCS-8-capture-before-input` | Deferred captures run on the next tick, a microtask. |

## Conformance suite

| Run | Command | Result |
| --- | --- | --- |
| MUST (blocking) | `pnpm test:conformance` | 418 passed, 41 skipped (37 SHOULD-level, 4 non-blocking). |
| SHOULD (advisory) | `pnpm test:conformance:advisory` | 37 passed; the rest not selected or not applicable. |

## SHOULD requirements

All SHOULD requirements addressed to implementations are followed, with the qualifications below.

## Deviations

| Topic | Behavior | Reason |
| --- | --- | --- |
| Restoring focus after a submission (§8, Editing During Submission) | Focus is restored only if it is still on the container or the document body. | If the user has moved focus elsewhere meanwhile, taking it back would be disruptive. |

## Interpretations

- **`onDirtyChange` across openings.** The baseline capture at opening counts as a recapture (§8, Dirty Tracking). A consumer that closed a dirty container receives `false` when it next opens.
- **Dirty tracking before the first capture.** `isDirty` is `false` until the content of the opening has rendered. Content that renders later, such as an async component, needs `resetDirtyBaseline()`.
- **Toggling `open` off and on within one tick** is not observed, because Vue applies only the final value.
- **Dialog primitives in slot content.** The regions are rendered once, outside the dialog's component tree, so that a position change keeps the form. reka dialog primitives such as `DialogClose` cannot be used in slot content; close with `requestClose`.
- **Server rendering.** The server's markup holds the form directly. After hydration it mounts once more into the movable surface, so a value typed before hydration is lost.

## Not implemented (optional)

- Non-blocking rendering of edge-anchored positions (§10, MAY). They are overlays.
- A choice of initial focus target other than `autofocus` (§8.1, MAY).
