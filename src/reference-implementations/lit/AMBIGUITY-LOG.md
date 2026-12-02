# Ambiguity log: Lit implementation of FCS v0.2.0

> **Resolution.** This log is the record of the clean-room run and is kept as written. The specification **v0.9.0** resolves A-01, A-03 to A-26, A-29, A-30, A-32, A-35, A-38 (with VV-06 of the shadcn-vue vee-validate trial), A-39 to A-41, A-45 and A-46; see the [changelog](../../../docs/CHANGELOG.md). The conformance suite gained tests for the divergences that A-47 lists, where the specification decided them. A-02, A-27, A-28, A-31, A-33, A-34, A-36, A-37 and A-42 to A-44 are not addressed. Paths in this log, the brief and the run log are those of the time, when this folder was `src/lit`.

Entries are numbered in the order they were found. `Phase: read` entries were written after reading
`spec/specification.md`, appendices A–J, the suite README, `src/adapter.ts`, `src/nodes.ts` and
`COVERAGE.md`, and before any implementation code existed. The suite's test sources had not been read
at that point.

## Access-rule incidents

### I-01: commit subjects of a forbidden path were shown by the harness
- **When:** before the first action of the session (phase: read).
- **What was seen:** the coding harness attached a `git status` snapshot to the session, including five recent
  commit subject lines. Three concern the reference implementations, among them
  "keep consumer answers that arrive while React hides the container" and "do not warn when a closed
  container opens with a new position kind". Later, a `git log --oneline -3` run for orientation printed
  one of these subjects again ("make the hidden-tree queue a const").
- **What was not seen:** no file contents, diffs, directory listings or searches of any forbidden path.
- **Possible influence:** the subjects hint at two edge cases (answers arriving while the UI is hidden; a
  position-kind change between openings). Decisions on position-kind changes (A-22) and late answers (A-16)
  are derived from the specification text, but a reader should know the hints were visible.

### I-02: a root file outside the allowed list was requested
- **When:** phase 3.
- **What happened:** one command ran `cat .gitignore` at the repository root, which is not on the brief's
  list of readable files (nor on the forbidden list). It printed nothing, so no content was seen.

## Entries

### A-01 — Rejecting or ignoring an invalid position is two different behaviours
- **Where:** §3, "Any value outside this set MUST be rejected or ignored by implementations."
- **Category:** spec-ambiguous
- **Severity:** material
- **Phase:** read
- **Question:** `position` is required, so what is rendered once an invalid value is "ignored"? Does the same rule cover `mobilePosition`?
- **Readings considered:** (a) throw; (b) keep the last valid value, and use some fallback if there never was one; (c) always fall back to a fixed position; (d) render nothing.
- **Decision:** (b), with `center` as the fallback when no valid value was ever given, plus a console warning. An invalid `mobilePosition` is treated as not specified.
- **Suggested spec change:** "An invalid value MUST be treated as if the property had not changed; if no valid value has been given, implementations MUST … . An invalid `mobilePosition` MUST be treated as not specified."

### A-02 — Default title is both a table default and a SHOULD
- **Where:** §4, Default Values ("`title` | `"Form"`") against §8.1 Header Region, "the text SHOULD be "Form"".
- **Category:** spec-editorial
- **Severity:** minor
- **Phase:** read
- **Question:** Is "Form" binding? What happens when the consumer sets an empty or whitespace-only title, given the heading MUST have non-empty text?
- **Readings considered:** (a) render what was set; (b) treat blank as unset.
- **Decision:** (b): blank titles fall back to "Form".
- **Suggested spec change:** "An empty or whitespace-only `title` is treated as not set."

### A-03 — `title` collides with the HTML global attribute
- **Where:** §4, `title?: string // default header title`; §8.1, "through the `title` property (§4) or its idiomatic equivalent".
- **Category:** web-components-fit
- **Severity:** material
- **Phase:** read
- **Question:** Every `HTMLElement` already has a `title` property/attribute that shows a tooltip over the element and all descendants, and feeds accessible descriptions. Using it would put a tooltip on the whole form.
- **Readings considered:** (a) reuse `title`; (b) a differently named property; (c) reuse `title` and neutralise the tooltip.
- **Decision:** (b): property `formTitle`, attribute `form-title`. The native `title` keeps its platform meaning.
- **Suggested spec change:** Note in §4 that custom-element implementations should not reuse the global `title` attribute.

### A-04 — Native slots cannot express presence, slot data or the single form
- **Where:** §8.1, "A provided slot that renders nothing is not absent"; §11, Slot Data.
- **Category:** web-components-fit
- **Severity:** blocking
- **Phase:** read
- **Question:** With native `<slot>`: slot content cannot receive data; a "provided slot that renders nothing" has no assigned nodes and is indistinguishable from an absent one; and slotted light-DOM controls are not descendants of a `<form>` inside a shadow root, so they join neither its `FormData` nor its events.
- **Readings considered:** (a) native slots plus a context protocol; (b) render functions supplied as a property; (c) consumer-supplied `<form>` (forbidden by "exactly one form" owned by the container).
- **Decision:** (b), rendered into light DOM. See DESIGN.md §1 and §3. Native slots are not used at all.
- **Suggested spec change:** Add a note to §11 that "slot" means a content extension point and need not be an HTML `<slot>`; note that content must be tree descendants of the `<form>`.

### A-05 — ID references and `form=` assume one DOM tree
- **Where:** §8.1, "The `<form>` element MUST have an `id` that is unique within the document"; "referencing the title heading by setting `aria-labelledby`"; `form="{formId}"`.
- **Category:** web-components-fit
- **Severity:** material
- **Phase:** read
- **Question:** `aria-labelledby`, `form=` and `getElementById` resolve within one tree. "Unique within the document" has no defined meaning for an element rendered in a shadow tree (its own, or the consumer's if the container is used inside another component).
- **Readings considered:** (a) shadow DOM with ARIA element reflection and manual form association; (b) light DOM with globally unique ids.
- **Decision:** (b). Ids carry a counter and a random suffix, so they are unique across all trees. When the container sits inside a consumer's shadow root the ids resolve in that root only; `document.getElementById(formId)` then fails.
- **Suggested spec change:** "unique within its node tree, and SHOULD be unique across the document".

### A-06 — Invalid submit results are unspecified
- **Where:** §6, Result Handling table.
- **Category:** spec-gap
- **Severity:** material
- **Phase:** read
- **Question:** How are `null`, `true`, a response object without `status`, an unknown `status`, or `error` without `errors` interpreted? `return await fetch(...)` is an easy mistake from plain JavaScript.
- **Readings considered:** (a) anything that is not `error`/`blocked` is success; (b) anything unrecognised is an error; (c) `null` like `undefined`, other unknown values are errors.
- **Decision:** (c). Treating an unrecognised value as success could close the container and discard unsaved work. `error` without `errors` gets empty `errors`.
- **Suggested spec change:** Add a row: "Any other value → same as a thrown error."

### A-07 — Do synchronous results settle synchronously?
- **Where:** §6, "When `onSubmit` returns or its promise settles"; §8 #2, "this call becomes the current submission".
- **Category:** spec-ambiguous
- **Severity:** material
- **Phase:** read
- **Question:** For a non-promise return, are #8–#10 applied during the `submit` event, or in a later tick? Are non-native thenables promises? If synchronous, `isSubmitting` is never observably `true` and no edit lock ever renders.
- **Readings considered:** (a) apply immediately; (b) always defer one microtask.
- **Decision:** (a) for non-thenables; thenables are adopted with `Promise.resolve`.
- **Suggested spec change:** "A non-promise return value settles the submission before the submit event's dispatch completes" (or the opposite, explicitly).

### A-08 — Order of "collect data" against "set isSubmitting"
- **Where:** §8 #2, "Set `isSubmitting=true` and `submitResult=null`. Collect `data`. Call `onSubmit(data)`".
- **Category:** spec-ambiguous
- **Severity:** material
- **Phase:** read
- **Question:** The listed order sets state first. A framework that re-renders synchronously could then disable fields (a common reaction to `isSubmitting`) before `data` is collected, dropping them from the data.
- **Readings considered:** (a) data is collected before any resulting re-render; (b) data reflects the DOM after consumers react to `isSubmitting`.
- **Decision:** (a). Rendering is asynchronous in Lit, but `fcs-state-change` listeners run synchronously, so data is collected before any listener or re-render.
- **Suggested spec change:** Swap the order: "Collect `data`. Set `isSubmitting=true` …".

### A-09 — "After its content has rendered" has no observable meaning for foreign content
- **Where:** §8, Dirty Tracking, "captured when the container enters `idle` … after its content has rendered"; #1 "Render content".
- **Category:** web-components-fit
- **Severity:** material
- **Phase:** read
- **Question:** Consumer content may contain custom elements that render, or set their form value, asynchronously, or consumers that render fields a frame later. The container cannot know when "content has rendered".
- **Readings considered:** (a) capture right after the container's own render; (b) also await the `updateComplete` of custom elements in the content; (c) wait a frame.
- **Decision:** (b). Anything later needs `resetDirtyBaseline()`.
- **Suggested spec change:** Define it as "after the implementation's own render has been applied; content that appears later requires `resetDirtyBaseline()`".

### A-10 — How to discard held values is unspecified, and conflicts with eager content
- **Where:** §8, Values Between Openings, "implementations MUST discard those values before capturing the dirty baseline"; §4, `lazy=false` "Loads content immediately when component mounts".
- **Category:** spec-gap
- **Severity:** material
- **Phase:** read
- **Question:** `form.reset()` fires a cancelable `reset` event that consumers see (and can veto), restores attribute defaults only, and does not reach custom elements without `formResetCallback`, `contenteditable`, or non-form UI state. Re-creating the content DOM breaks consumer references to elements. Are values set by *script* while closed "entered by the user"?
- **Readings considered:** (a) `form.reset()`; (b) re-create all slot content on every opening after the first; (c) both.
- **Decision:** (b): content is keyed by an opening counter. Declaratively rendered consumer values survive; DOM-held values do not.
- **Suggested spec change:** "Implementations MAY discard values by re-creating the content. Consumers MUST NOT rely on element identity across openings."

### A-11 — Inline: "removed when closed" against eager loading
- **Where:** §8, "For `inline`, `open=true` renders the container in the document flow and `open=false` removes it"; §4/§9, `lazy=false` loads content on mount.
- **Category:** spec-contradiction
- **Severity:** material
- **Phase:** read
- **Question:** A closed inline container with `lazy=false` must both be removed and have its content loaded.
- **Readings considered:** (a) not in the DOM (breaks eager loading); (b) in the DOM but `hidden`, so out of flow and out of the accessibility tree.
- **Decision:** (b).
- **Suggested spec change:** "removes it from the flow and the accessibility tree; its content MAY remain in the DOM, hidden".

### A-12 — How long is `closing`, and what is the container like during it?
- **Where:** §8 states table, "`closing` … The exit transition is running"; #12.
- **Category:** spec-gap
- **Severity:** material
- **Phase:** read
- **Question:** Is an exit transition required? With none, may #11 and #12 happen synchronously (making `closing` unreachable)? During `closing`, is a modal still modal, are edits allowed, and is `isDirty` still updated ("every open state" excludes it)?
- **Readings considered:** (a) synchronous when there is no animation; (b) always at least asynchronous.
- **Decision:** (b). A short CSS opacity transition for positioned containers; completion is awaited through `getAnimations()`, and is asynchronous even for inline and for reduced motion. The dialog stays modal until `closed`. `isDirty` is frozen from `closing` on.
- **Suggested spec change:** "`onCloseComplete` is always called asynchronously after #11, even without a transition."

### A-13 — Batched properties against event-like "open set to" transitions
- **Where:** §8 Transitions, "`open` set to `false`".
- **Category:** web-components-fit
- **Severity:** material
- **Phase:** read
- **Question:** Custom-element setters run synchronously; rendering batches. If `open` goes false→true in one task, is that two transitions (#11, #13: values discarded, baseline recaptured) or nothing (React-like batching)? If it is batched, `requestClose` called right after `open=false` would still act, though it "has no effect in `closing`".
- **Readings considered:** (a) each assignment is an event; (b) only the value at render time counts.
- **Decision:** (a): the state machine is driven synchronously from the `open` setter once connected; DOM effects follow in the update.
- **Suggested spec change:** "Implementations MAY coalesce changes to `open` made in one render batch."

### A-14 — `onDirtyChange` across openings
- **Where:** §8, "When the baseline is recaptured … If the last-notified value was `true`, `onDirtyChange(false)` is called immediately" and "The initial last-notified value is `false`"; #1 "Set … `isDirty=false`".
- **Category:** spec-ambiguous
- **Severity:** material
- **Phase:** read
- **Question:** A container closes while dirty after notifying `true`, then reopens. Is the opening capture a "recapture" (notify `false` at once)? Is last-notified reset silently? Or is #1's `isDirty=false` an ordinary change (notify after `debounceMs`)? A silent reset leaves the consumer believing the form is dirty.
- **Readings considered:** (a) immediate; (b) silent reset to `false`; (c) debounced like any change, last-notified carried over.
- **Decision:** (c). The text calls #1 a "capture", distinct from "recaptured", and carries no reset of last-notified.
- **Suggested spec change:** State in #1 whether the last-notified value is reset, and whether `onDirtyChange(false)` is due.

### A-15 — Edits made while confirming a close are discarded silently
- **Where:** §8 #6; Editing During Submission (locks only `submitting`).
- **Category:** spec-gap
- **Severity:** material
- **Phase:** read
- **Question:** While an asynchronous `onCloseStart` is pending the form is editable. If the form becomes dirty then, #3 is not re-evaluated, and #6 closes even with `preventCloseWhenDirty=true`.
- **Readings considered:** (a) follow #6 literally; (b) re-evaluate #3 on the answer; (c) lock editing while confirming.
- **Decision:** (a), following the table. Recorded as a spec risk.
- **Suggested spec change:** Add to #6 the condition "not (`preventCloseWhenDirty=true` and `isDirty=true`)".

### A-16 — A stale `onCloseStart` answer can satisfy a newer confirmation
- **Where:** §8, Ignored Events, "An `onCloseStart` answer that arrives when the container is no longer in `confirmingClose` MUST be ignored."
- **Category:** spec-gap
- **Severity:** material
- **Phase:** read
- **Question:** Ask (#5), consumer closes, reopens, user asks again (#5). The *first* promise now resolves while the container is in `confirmingClose`. The literal rule lets it close the new confirmation.
- **Readings considered:** (a) state test only; (b) track which request is current, as for submissions.
- **Decision:** (b).
- **Suggested spec change:** "An answer applies only to the `onCloseStart` call that put the container in its current `confirmingClose` state."

### A-17 — A deferred success capture can be interrupted by a close request
- **Where:** §6/§8, "If the container has left `idle` or started another submission before a deferred capture happens, the implementation MUST skip the capture and that call."
- **Category:** spec-gap
- **Severity:** material
- **Phase:** read
- **Question:** The container is `idle` and editable between settlement and capture. (1) Edits made in that window are absorbed into the baseline, so unsaved input is treated as saved. (2) A close request in the window enters `confirmingClose`: capture is skipped, `isDirty` stays `true` after a successful save, and the user may be asked to discard saved changes.
- **Readings considered:** (a) capture synchronously where possible; (b) keep the lock until the capture.
- **Decision:** keep the deferral as short as possible: the container's own render, plus the `updateComplete` of custom elements in the content (A-09). With native content that is microtasks only, so no user input can interleave. A custom element whose update takes longer reopens both windows.
- **Suggested spec change:** "The lock of Editing During Submission remains until the capture."

### A-18 — "Changes not yet written to the DOM" cannot be known across rendering systems
- **Where:** §8, "The recapture after a `success` result MUST include every value change the consumer made before the settlement, including changes the framework has not yet written to the DOM."
- **Category:** web-components-fit
- **Severity:** material
- **Phase:** read
- **Question:** The consumer's renderer (another Lit element, another framework, `requestAnimationFrame`) is not the container's. There is no way to know how long to defer.
- **Readings considered:** (a) defer to the container's `updateComplete`; (b) wait a task or frame (widens A-17).
- **Decision:** (a), including `updateComplete` of custom elements in the content. Consumers whose renders are slower must render before settling.
- **Suggested spec change:** Scope the sentence to "pending renders of the implementation's rendering system".

### A-19 — Controls associated through `form=` are in the data but not "within the `<form>`"
- **Where:** §8, "an `input`, `change`, or `reset` event dispatched within the container's `<form>`"; §6 Submit Data; Editing During Submission.
- **Category:** spec-gap
- **Severity:** material
- **Phase:** read
- **Question:** A named control outside the form (an `outsideForm` footer, the header) with `form="{formId}"` is part of `new FormData(form)`, but its events are not dispatched within the form, and `inert` on the content region does not lock it.
- **Readings considered:** (a) only events inside the form count; (b) any event from a control whose form owner is the container's form.
- **Decision:** (b) for dirty tracking; the submission lock also covers every named non-button control of `form.elements`.
- **Suggested spec change:** "…dispatched within the container's `<form>` or by a control whose form owner it is".

### A-20 — DOM changes that alter the data are not "observable value changes"
- **Where:** §8, "`isDirty` is `true` while the current form values differ from the baseline."
- **Category:** spec-ambiguous
- **Severity:** material
- **Phase:** read
- **Question:** Conditional fields appearing, disappearing or being disabled change `FormData` without any event. The first sentence says `isDirty` is true; the second only requires updates on listed events. Form-associated custom elements calling `setFormValue` emit nothing either.
- **Readings considered:** (a) observe DOM mutations; (b) update only on observable changes.
- **Decision:** (b). `isDirty` may be stale until the next event.
- **Suggested spec change:** Say explicitly whether adding or removing controls is observable.

### A-21 — Which controls and regions must be locked, and how
- **Where:** §8, Editing During Submission.
- **Category:** spec-gap
- **Severity:** material
- **Phase:** read
- **Question:** The only method named (`inert` on the content region) misses controls elsewhere and hides content from assistive technology, which the text notes without offering a conforming alternative. `readonly` does not apply to many controls; `disabled` is forbidden. "Prevent the user" is also unclear for custom elements and `contenteditable` that are not part of the data.
- **Readings considered:** (a) `inert` on content; (b) event blocking; (c) per-control `inert`.
- **Decision:** `inert` on the content and notifications regions, plus `inert` on each named non-button form-owned control elsewhere.
- **Suggested spec change:** Name an accessible technique, or state that hiding content from assistive technology during submission is acceptable.

### A-22 — A consumer-driven `position` change while open is unspecified
- **Where:** §10.1, Responsive Adaptation Requirements (covers only viewport changes).
- **Category:** spec-gap
- **Severity:** material
- **Phase:** read
- **Question:** The consumer may change `position` while open, including between `inline` and positioned, which changes modality and focus rules. Must values and state survive? Must focus move in?
- **Readings considered:** (a) like a responsive change; (b) close and reopen; (c) undefined.
- **Decision:** (a): nodes are moved, state kept, no callbacks, focus kept inside if it was inside.
- **Suggested spec change:** Extend §10.1 to "any change of the effective position".

### A-23 — "No focusable target" has two scopes
- **Where:** §8.1, Accessibility, "focus the element … marked with `autofocus` … If there is none, it SHOULD focus the first focusable element in the content region. … If there is no focusable target, it MUST focus the container element itself."
- **Category:** spec-ambiguous
- **Severity:** material
- **Phase:** read
- **Question:** Content has nothing focusable but the footer has buttons. Is there a "focusable target"?
- **Readings considered:** (a) targets are autofocus and content only, so focus the container; (b) any focusable element in the container.
- **Decision:** (a).
- **Suggested spec change:** "If neither exists, it MUST focus the container element itself."

### A-24 — "The element that opened it" is not defined, nor when to return focus
- **Where:** §8.1, "When a positioned container closes, it SHOULD return focus to the element that opened it."
- **Category:** spec-ambiguous
- **Severity:** material
- **Phase:** read
- **Question:** Consumers open containers from script or after loading. Return on entering `closing` or at `closed`? What if the consumer moved focus meanwhile, or reopens during `closing`?
- **Readings considered:** opener = focused element at the time of #1 (deep, through shadow roots).
- **Decision:** that; kept across a reopen from `closing`; focus returned at `closed`, only if focus is still in the container or on `body`.
- **Suggested spec change:** "the element that had focus when the container opened".

### A-25 — "Mount" and "unmount" are not defined for custom elements
- **Where:** §8, Initial State; Submission Tracking, "if the container is still mounted".
- **Category:** web-components-fit
- **Severity:** material
- **Phase:** read
- **Question:** `disconnectedCallback`/`connectedCallback` also fire when an element is merely moved. Moving a modal `<dialog>` silently removes it from the top layer.
- **Readings considered:** (a) every disconnect is an unmount; (b) unmount only if still disconnected after a microtask.
- **Decision:** (b). A move keeps state and re-applies modality. A real reconnect is a new mount.
- **Suggested spec change:** none; note in an appendix for Web Components.

### A-26 — "Standard state management patterns" has no web-component answer
- **Where:** §7, "Implementations MUST expose these states through their standard state management patterns"; "to the consumer".
- **Category:** web-components-fit
- **Severity:** material
- **Phase:** read
- **Question:** Are readable properties enough, or must the consumer be able to observe changes? §4 has no callback for `isSubmitting` or `submitResult`.
- **Readings considered:** (a) getters only; (b) getters plus a change event.
- **Decision:** (b): read-only properties, methods, and an `fcs-state-change` event.
- **Suggested spec change:** "…and MUST let the consumer observe changes to them."

### A-27 — Delivery of callbacks with return values is awkward in DOM idiom
- **Where:** §4, `onSubmit`, `onCloseStart`.
- **Category:** web-components-fit
- **Severity:** minor
- **Phase:** read
- **Question:** DOM events cannot return values. Also, consumer render functions' `@event=${this.method}` listeners are bound to the *container* by Lit (`host` option), which surprises consumers.
- **Readings considered:** (a) function properties; (b) events with `respondWith()`.
- **Decision:** function properties; listener `this` is documented (use arrow functions).
- **Suggested spec change:** none.

### A-28 — HTML attributes cannot express defaults that are `true`
- **Where:** §4, `closeOnSuccess?: boolean // default: true`.
- **Category:** web-components-fit
- **Severity:** minor
- **Phase:** read
- **Question:** A boolean attribute can only turn a `false` default on.
- **Readings considered:** (a) property only; (b) string attribute `close-on-success="false"`; (c) inverted attribute name.
- **Decision:** (b).
- **Suggested spec change:** none.

### A-29 — Platform close requests without a key event
- **Where:** §8, Note: "Other platform close requests have no `keydown` event to cancel; where supported, `closedby="none"` stops them".
- **Category:** spec-gap
- **Severity:** material
- **Phase:** read
- **Question:** With `closedby="none"` an Android back gesture does nothing at all. Should it instead issue a close request, and with which reason? What if the platform or a script closes the dialog anyway, against "The container MUST NOT change its own visibility"? `<form method="dialog">`/`formmethod="dialog"` buttons also exist.
- **Readings considered:** (a) swallow; (b) treat the `cancel` event as an `escape` request.
- **Decision:** (a), following the note. A dialog closed while the machine is open is reopened. Without `closedby` support the `cancel` event is cancelled.
- **Suggested spec change:** State which `CloseReason` a keyless platform close request has.

### A-30 — Escape consumed by something inside the container
- **Where:** §10, "Escape closes"; §4, `escape` "The Escape key".
- **Category:** spec-gap
- **Severity:** material
- **Phase:** read
- **Question:** Escape may belong to an open popover, a combobox list, an IME composition, a search field, or a nested container. Does it still issue a close request?
- **Readings considered:** (a) always; (b) not when composing, repeated, already `defaultPrevented`, inside an open popover, or inside a nested dialog.
- **Decision:** (b).
- **Suggested spec change:** "An Escape key press that content has already handled (for example by calling `preventDefault()`) is not a close request."

### A-31 — Outside interaction and elements outside the container that belong to it
- **Where:** §8, "Whether outside interaction issues a close request is implementation-defined"; §10, `center` "backdrop interaction".
- **Category:** spec-editorial
- **Severity:** minor
- **Phase:** read
- **Question:** §10 lists backdrop interaction for `center`, which reads as required, while §8 makes it optional. §10.1 says drawers are "dismissible", also undefined.
- **Readings considered:** (a) required for center; (b) optional.
- **Decision:** (b), and implemented: a press and release on the backdrop requests `outside`.
- **Suggested spec change:** Define "backdrop interaction" and "dismissible" as cross-references to §8.

### A-32 — A native modal dialog does not strictly trap focus
- **Where:** §10, Overlay, "focus trapped within the container".
- **Category:** web-components-fit
- **Severity:** material
- **Phase:** read
- **Question:** `showModal()` makes the page inert but lets sequential navigation leave the document (browser UI). The spec names the native element as providing semantics, but not whether its focus behaviour counts as a trap.
- **Readings considered:** (a) native behaviour is enough; (b) wrap Tab at both ends.
- **Decision:** (b), with a small keydown handler.
- **Suggested spec change:** "The focus behaviour of a native modal dialog satisfies this requirement", or say it does not.

### A-33 — Retry affordance semantics
- **Where:** §6, "If an implementation presents a retry affordance, activating it MUST call `retry`."
- **Category:** spec-gap
- **Severity:** minor
- **Phase:** read
- **Question:** Is a retry a new submission? `retry` receives nothing and has no handle on the form (only `formId`). Where may the control go, given the default footer has "exactly two buttons"? May it be pressed twice?
- **Readings considered:** (a) just call it; (b) call it and clear the result.
- **Decision:** (a); the control is in the default notifications; errors thrown by `retry` are reported, not propagated.
- **Suggested spec change:** "Calling `retry` does not change container state; a retry that resubmits calls `requestSubmit()` on the form."

### A-34 — Finding a field's label
- **Where:** §6, "each identified with its field (for example by the field's label, or by its name if no label is available)".
- **Category:** spec-ambiguous
- **Severity:** minor
- **Phase:** read
- **Question:** For radio or checkbox groups each `<label>` names an option, not the field. Wrapping labels contain the control's own text (select options). Is a placeholder or `title` a label?
- **Readings considered:** (a) first associated label; (b) `legend` for groups, then ARIA name, then label text without control content, then name.
- **Decision:** (b).
- **Suggested spec change:** none.

### A-35 — Appendix H contradicts the polite live region
- **Where:** Appendix H, "use … `aria-live="assertive"` for errors"; §8.1, "MUST be a polite live region".
- **Category:** spec-contradiction
- **Severity:** minor
- **Phase:** read
- **Question:** Assertive on the region itself would violate §8.1; appendices are informative, so §8.1 governs.
- **Readings considered:** nested `role="alert"` or none.
- **Decision:** polite region only (nested alert is MAY).
- **Suggested spec change:** Reword Appendix H to "a nested `role="alert"` element".

### A-36 — Stale appendix content
- **Where:** Appendix J (diagram mentions `resetOnClose`, lacks states); Appendix G ("scrollable if content exceeds container height", absent from §8.1); Appendix E (points to a reference implementation as the example).
- **Category:** spec-editorial
- **Severity:** minor
- **Phase:** read
- **Question:** G states a "Behavioral Guarantee" that no normative text requires.
- **Readings considered:** n/a.
- **Decision:** content region scrolls anyway.
- **Suggested spec change:** Redraw the diagram; move the scroll guarantee into §8.1 or delete it.

### A-37 — Close requests and submits in states the lists omit
- **Where:** §8, Ignored Events.
- **Category:** spec-editorial
- **Severity:** minor
- **Phase:** read
- **Question:** Submit events in `closed` and close requests in `closing`/`closed` are not listed (only `requestClose` is covered by §7).
- **Readings considered:** ignored.
- **Decision:** both ignored; native submission cancelled.
- **Suggested spec change:** Add `closed` to the first bullet and a bullet for close requests in `closing`/`closed`.

### A-38 — Native constraint validation is left open
- **Where:** Appendix D, "Unless the implementation sets `novalidate` on its form".
- **Category:** spec-gap
- **Severity:** minor
- **Phase:** read
- **Question:** Whether `onSubmit` runs for an invalid form differs between conforming implementations.
- **Readings considered:** native validation or `novalidate`.
- **Decision:** native validation (no `novalidate`).
- **Suggested spec change:** Decide it in §8, Native Submission.

### A-39 — `lazy`: what is "content", and eager rendering of data-dependent slots
- **Where:** §9, "defer rendering content until the container first enters `idle`".
- **Category:** spec-ambiguous
- **Severity:** minor
- **Phase:** read
- **Question:** Content slot only, or all slots? With `lazy=false`, are slot functions run while closed?
- **Readings considered:** (a) content only; (b) every consumer slot.
- **Decision:** (b): with `lazy=true` no slot function runs before the first opening; with `lazy=false` all run from mount.
- **Suggested spec change:** "content" → "the `content` slot".

### A-40 — Content and focus rules assume a rendering tree the platform does not guarantee
- **Where:** §8, Dirty Tracking, "an `input`, `change`, or `reset` event dispatched within the container's `<form>`".
- **Category:** web-components-fit
- **Severity:** material
- **Phase:** implement
- **Question:** Web-component controls do not behave like native ones here. `change` events are not composed, so one from inside a control's shadow root never reaches the form. A form-associated element that calls `setFormValue` dispatches nothing. A control in a shadow root that is not form-associated is in no `FormData` at all.
- **Readings considered:** (a) require such controls to dispatch `input` on the host; (b) intercept `ElementInternals`.
- **Decision:** (a), the platform behaviour; documented in the README. Listeners are attached to the element's root node in both phases.
- **Suggested spec change:** Add a note: custom form controls MUST (consumer requirement) be form-associated and dispatch a bubbling `input` event when their value changes.

### A-41 — An element can mount before the consumer has configured it
- **Where:** §8, Initial State, "If `open` is `true` at mount, transition #1 applies immediately: the dirty baseline is captured".
- **Category:** web-components-fit
- **Severity:** material
- **Phase:** implement
- **Question:** `<fcs-form-container open>` in markup mounts when parsed or upgraded, before any script has assigned `slots` or `onSubmit`. The baseline is then taken from an empty form; content assigned later makes the form "dirty" at the first event, even when no value differs from what was shown.
- **Readings considered:** (a) mount is `connectedCallback`; (b) wait until `slots` is assigned (invents a state, and a slot-less container would never open).
- **Decision:** (a). The README tells consumers to assign `slots` and callbacks before `open`, or to call `resetDirtyBaseline()`.
- **Suggested spec change:** "…captured once the content supplied at mount has rendered", with a note for declarative hosts.

### A-42 — "Slot data stays current" does not cover the consumer's own state
- **Where:** §11, "Implementations MUST provide the following to slot content".
- **Category:** web-components-fit
- **Severity:** minor
- **Phase:** design
- **Question:** The container re-runs render functions when its own state changes, but cannot know that the consumer's state changed. Frameworks with one render tree get this for free.
- **Readings considered:** (a) consumer reassigns `slots` or calls `requestUpdate()`; (b) a reactive-store protocol.
- **Decision:** (a).
- **Suggested spec change:** none.

### A-43 — Opening focus on a native modal dialog happens twice
- **Where:** §8 #1, "Capture the dirty baseline. Move focus"; §8.1, "A native `<dialog>` MUST NOT be given a `tabindex` attribute".
- **Category:** web-components-fit
- **Severity:** minor
- **Phase:** implement
- **Question:** `showModal()` runs the platform's focusing steps at once (possibly on a header or footer control), before the baseline capture and the specified target selection. Focusing the dialog itself without `tabindex` relies on the engine treating `dialog.focus()` as valid; only Chromium was tested.
- **Readings considered:** (a) override after the capture; (b) steer the platform with temporary `autofocus` attributes.
- **Decision:** (a).
- **Suggested spec change:** Note that a transient platform focus before the specified one is acceptable.

### A-44 — When must a scrolling region's `tabindex` be right?
- **Where:** §8.1, Accessibility, "a region that scrolls and contains no focusable element SHOULD take `tabindex="0"`".
- **Category:** spec-ambiguous
- **Severity:** minor
- **Phase:** implement
- **Question:** Scrolling depends on content, viewport, fonts and images, all of which change without any container state change.
- **Readings considered:** (a) check on render; (b) observe sizes and DOM changes.
- **Decision:** (b): `ResizeObserver` and `MutationObserver`, plus a check after each update.
- **Suggested spec change:** none.

### A-45 — The suite requires light DOM for consumer content
- **Where:** `src/conformance/src/context.ts` (`maybeForm`, `title`, `status`), against the README's "works with any framework".
- **Category:** suite
- **Severity:** material
- **Phase:** iterate
- **Question:** The suite finds the form with `document.querySelector(probe).closest('form')`, the title with `document.getElementById`, and the status region with `form.querySelector('[role="status"]')`. None crosses a shadow boundary, so a shadow-DOM implementation that conforms to the specification could not pass, and a role set through `ElementInternals` would not be seen.
- **Readings considered:** n/a.
- **Decision:** No effect here (light DOM was chosen from the specification before the sources were read). Recorded.
- **Suggested spec change:** Either state in the specification that regions and the form must be in the document tree, or let adapters supply the locators.

### A-46 — The suite demands a stricter focus trap than a native modal dialog
- **Where:** `suites/semantics.ts`, `expectModal`; spec §10, "focus trapped within the container".
- **Category:** suite
- **Severity:** material
- **Phase:** iterate
- **Question:** Resolves A-32 in the suite's favour without the specification saying so. Verified by experiment: with the Tab wrap removed (native `showModal()` only), `FCS-10-center-modal` and all four `FCS-10-overlay-modal` tests fail with "focus stays inside after Tab 5".
- **Readings considered:** see A-32.
- **Decision:** keep the wrap.
- **Suggested spec change:** As A-32. The specification presents the native element as providing the semantics, so an implementer will not expect to need extra code.

### A-47 — The suite accepts either reading of many material ambiguities
- **Where:** `src/conformance/src/suites/`.
- **Category:** suite
- **Severity:** material
- **Phase:** iterate
- **Question:** Two implementations could both pass and behave differently. No test was found that constrains: a stale answer meeting a new confirmation (A-16; the "after reopening" test makes no second request); `onDirtyChange` across openings (A-14); `null` and malformed results (A-06); controls associated through `form=`, for dirty tracking or the lock (A-19, A-21); edits during `confirmingClose` (A-15); Escape handled by content (A-30); focus when only the footer is focusable (A-23; the test empties the footer); `lazy` for slots other than content (A-39); the fallback for an invalid position (A-01); inline hidden against removed (A-11); a consumer-driven position change (A-22); element moves (A-25).
- **Readings considered:** n/a.
- **Decision:** own component tests cover most of the readings chosen here.
- **Suggested spec change:** Decide these in the specification, then add tests.

## Summary

47 entries (A-01 to A-47), plus 2 access incidents (I-01, I-02). 39 entries were written at first read,
before any code existed. A-40 to A-47 were written together after the first full run, including those
whose `Phase` records that the issue arose earlier, during design or implementation.

| Category | blocking | material | minor | total |
| --- | --- | --- | --- | --- |
| spec-gap | 0 | 11 | 2 | 13 |
| spec-ambiguous | 0 | 7 | 3 | 10 |
| spec-contradiction | 0 | 1 | 1 | 2 |
| spec-editorial | 0 | 0 | 4 | 4 |
| web-components-fit | 1 | 10 | 4 | 15 |
| suite | 0 | 3 | 0 | 3 |
| **total** | **1** | **32** | **14** | **47** |

### The three entries that matter most

1. **A-16, a stale `onCloseStart` answer can close a newer confirmation.** The rule tests only the
   state, so following it literally lets an answer to an abandoned request close the container.
   Submissions have identity tracking; close confirmations need it too.
2. **A-15, edits made while confirming a close are lost, even with `preventCloseWhenDirty`.** Following
   the transition table exactly discards unsaved work in a container configured to protect it.
3. **A-19, controls associated through `form=` are submitted but not covered.** Their events are not
   "within the `<form>`" and the one named locking technique does not reach them, in exactly the layout
   (`outsideForm`) the specification offers.

For the research question (can this be built in another paradigm?), also see A-04 and A-05 (the
content model assumes one DOM tree and render-function slots) and A-45 (the suite cannot test a
shadow-DOM implementation at all).
