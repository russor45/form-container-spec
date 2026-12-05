# 📦 CHANGELOG

All notable changes to the Form Container Specification will be documented in this file.

---

## [Unreleased] — v0.9.0 draft

Resolves the findings of two clean-room implementations built from the specification alone, and of a vee-validate + zod trial in the shadcn-vue consumer. The entry numbers refer to their logs: A-nn for [Lit](../src/reference-implementations/lit/AMBIGUITY-LOG.md), NG-nn for [Angular](../src/reference-implementations/angular/AMBIGUITY-LOG.md), VV-nn for [shadcn-vue](../src/consumers/shadcn-vue/VEE-VALIDATE-FINDINGS.md).

### Added
- Appendix K, implementing FCS as a custom element (informative) (A-03, A-04, A-05, A-13, A-18, A-25, A-29, A-32, A-41, A-45, A-46).
- A consumer MUST: render every control that contributes to the submit data in the `content` slot (A-19, A-21).
- Dirty inactivity (§4, §8): an opt-in `dirtyInactivityMs` and `onDirtyInactivity`. The container calls `onDirtyInactivity()` once the form has stayed dirty with no value change for that time. Each value change restarts the timer, and it stops when the form becomes clean or leaves `idle`. Appendix D shows a reminder pattern.
- Submit details (§4, §6): `onSubmit` receives `{ submitter }` as a second argument, the element that started the submission or `null`, so that several submit buttons can be told apart. Appendix D shows a pattern.
- Restart while open (§4, §7, §8, §8.1): a `formKey` property and a `restart()` action start the container over (transition #14), so that one record's edits, result, or submission never carry into another. Focus outside the container is left alone.
- Custom form values (§4, §6, §7, §8, §11), an optional feature (MAY): a `getValues` value source, a `valuesEqual` comparison override, and a `notifyValueChange()` action. When values live in component state or a form library, the container reads, compares, and submits them without hidden inputs or synthetic `input` events. A built-in comparison for supplied values treats an `undefined` key like a missing one. It replaces the "integrates a form library MAY" paragraph of §6 (VV-02, VV-07, VV-08, VV-09).

### Changed
- Escape on an `inline` container is not a close request (NG-01). An open `auto` popover inside the container consumes Escape wherever focus is (NG-06).
- The skip rule for a deferred capture covers every deferred capture, including `resetDirtyBaseline()`. The capture on entering `idle` is never skipped. The conditions of #8 and #9 are evaluated at settlement (NG-07, NG-08, NG-12).
- Content has rendered once writes that the framework itself defers have been applied (NG-19).
- An `error` result with no message renders a generic failure message (NG-15). A group of controls with one name is identified by its group label (NG-14).
- Events that a position change itself causes are not value changes (NG-10). The same holds for events that a restart itself causes, such as a `change` event from a focused field as it is removed (VV-13). A restart does not cancel a focus move that the opening still owes (NG-11).
- An `inline` container MAY hold focus during a submission; focus is restored only if it has not moved outside the container (NG-09, NG-13).
- The `retry?: () => void` member of an `error` result is replaced by `retryable?: boolean`. The retry affordance, and a new `retry()` action, submit the form again as any other submission: current values, the same submitter, locked and tracked.
- An unrecognised `onSubmit` result is treated like a thrown error. `null` is success. An `error` result without `errors` has `errors: {}` (A-06).
- The baseline capture on opening counts as a recapture, so `onDirtyChange(false)` is sent immediately if `true` was last notified (A-14).
- A consumer change of `position` or `mobilePosition` while open, including between `inline` and a positioned value, preserves everything a breakpoint change preserves. "Responsive Adaptation" is now "Position Changes" (A-22).
- Escape is not a close request while composing, on key repeat, or when content has handled it (A-30).
- A closed inline container is removed from the flow and the accessibility tree; its content MAY remain in the DOM, hidden (A-11).
- `lazy=false` permits, and no longer requires, rendering before the first opening; "content" means all consumer slots (A-39).
- Implementations SHOULD NOT make the notifications region inert during a submission (A-21).
- An `onCloseStart` answer applies only to the call that put the container in its current `confirmingClose` (A-16).
- "Trapped" focus means Tab and Shift+Tab wrap within the container (A-32, A-46).
- The repository is now `form-container-spec`. The conformance suite and the reference implementations are published under the `@form-container-spec/*` scope instead of `@form-container-spec/*`. The shadcn reference implementations keep their ID registry under `Symbol.for('form-container-spec.ids')`. Copies built before this change use the old key, so an old and a new copy on one page don't detect each other's duplicate IDs.

### Clarified
- Callbacks may be delivered through several events, but those whose presence or return value matters need a function-valued property or equivalent; the advice on the global `title` applies to any host element (NG-02, NG-03, NG-04).
- `undefined` means not given (NG-05). The Angular entry of §10.1 no longer implies a forms library integration (NG-16).
- The fallback for an invalid `position` or `mobilePosition` (A-01).
- Which returned values are promises (A-07).
- `data` is collected before `isSubmitting` is set (A-08).
- What "content has rendered" means (A-09).
- Content may be re-created to discard values (A-10).
- `onCloseComplete` is always asynchronous; modality during `closing` is implementation-defined (A-12).
- Edits during `confirmingClose` (A-15).
- A deferred capture should run before further user input (A-17).
- Changes that dispatch no event are not observable value changes (A-20).
- When the container itself takes focus (A-23).
- Which element opened the container, and when focus returns (A-24).
- State exposure should let the consumer react to changes (A-26).
- Appendix H: errors use a nested `role="alert"` element (A-35).
- "Within the `<form>`" follows the event's composed path (A-40).
- `submitResult` describes the most recent submission; later value changes do not update it (VV-05).
- Constraint validation runs before the `submit` event, so `onSubmit` is not called for a form the browser finds invalid. Implementations MAY offer a way to turn it off, such as `novalidate` on their form (VV-06, A-38).

---

## [v0.2.0] — draft
### Added
- Conformance section (§1.2): RFC 2119/8174 keywords, implementation and consumer conformance classes, normative vs. informative content.
- Lifecycle state machine (§8): states, a transition table, close guards and their order, dirty tracking, and late settlement.
- `CloseReason`, passed to `onOpenChange` (second argument) and to `onCloseStart`.
- `submitResult` state (§7), and slot data (`formId`, `isDirty`, `isSubmitting`, `submitResult`) (§11).
- Region structure (§8.1): a single `<form>` with an `id`, no landmark roles on regions, and a persistent notifications live region.
- A provided slot that renders nothing is not absent, so no default replaces it (§8.1).
- `footerPlacement` (`insideForm` | `outsideForm`).
- A consumer SHOULD: with a custom `notifications` slot, tell assistive technologies when a submission fails or is blocked (§6).
- Appendix D pattern for loading values after opening (informative).

### Changed
- Renamed from Form Container Protocol (FCP) to **Form Container Specification (FCS)**. The document is now `spec/specification.md`, and conformance requirement IDs start with `FCS-` instead of `FCP-`. Requirements are unchanged.
- The scope is stated as the web platform (§1, §1.2, §2): the specification is framework-agnostic among web UI frameworks, and native UI platforms are out of scope.
- The LLM-friendly claim (§1.1) is stated as what it means: an LLM that generates a form gets specified, tested behavior from the component instead of building it.
- When `mobilePosition` is unset, the default mobile mapping now applies. Set `mobilePosition` equal to `position` to opt out.
- The mobile breakpoint is a configurable default (768px) instead of a fixed value.
- A `void` return from `onSubmit` is defined as success. Thrown errors and rejections are defined as `error`.
- The Cancel button and other close requests go through close guards. A success-close does not.
- Slot `body` renamed to `content`.

### Removed
- The `pending` `SubmitResult` status. An unsettled promise from `onSubmit` already represents an in-progress submission (`isSubmitting`).
- `role="contentinfo"` and `role="heading"`/`aria-level` guidance for the footer and header regions.

---

## [v0.1.0] — 2025-07-01
### Added
- Initial draft of the spec, as the Form Container Protocol
- Defined core interaction boundaries
- Created repo structure and documentation scaffolding