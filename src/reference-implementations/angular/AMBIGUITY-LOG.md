# Ambiguity log

> **Resolution.** This log is the record of the clean-room run and is kept as written. The v0.9.0 draft resolves NG-01, NG-02, NG-03, NG-04, NG-05, NG-06, NG-07, NG-08, NG-09, NG-10, NG-11, NG-12, NG-13, NG-14, NG-15, NG-16 and NG-19; see the [changelog](../../../docs/CHANGELOG.md). NG-17 stays implementation-defined, and NG-18 is a note on the suite. NG-15 is now answered the other way: an `error` result without messages shows a generic message.

> Paths in this log and in [BRIEF.md](BRIEF.md) are those of the clean-room run, when this folder was `src/angular`. It is now `src/reference-implementations/angular`.

Entries are written when the guess is made. Kinds: spec gap · spec contradiction · spec unclear wording ·
suite vs spec mismatch · suite limitation for Angular · Angular-specific mapping.

## NG-01 Escape on an inline container

- **Where:** §4 "`escape` | The Escape key"; §8 "A **close request** is an expression of intent to close: Cancel,
  Escape, outside interaction…"; §10 "`inline`: Embedded behavior within document flow".
- **Question:** does Escape inside an inline container issue a close request?
- **Kind:** spec gap.
- **Options:** (a) Escape closes every position while focus is inside; (b) only positioned containers; (c) a
  consumer option.
- **Choice and why:** (b). Every normative "Escape closes" sentence is about positioned containers (§10 Modality,
  Appendix H), native forms do not react to Escape, and discarding an inline edit on Escape would surprise.
- **Decided by the suite?** No. `FCS-10-escape-closes` covers positioned values only, and
  `FCS-10-state-machine (inline)` closes with the cancel button.
- **Would another implementer plausibly choose differently?** Yes: "the state machine MUST apply identically to all
  position types" (§10) reads naturally as including Escape.
- **Suggested spec fix:** state in §8 Escape Key whether an inline container issues a close request for Escape.

## NG-02 `onOpenChange` as Angular outputs

- **Where:** §4 "`onOpenChange: (open: boolean, details?: { reason: CloseReason }) => void`".
- **Question:** an Angular output carries one value, and the two-way convention `[(open)]` needs `openChange` to emit
  exactly the boolean. Where does `details` go?
- **Kind:** Angular-specific mapping.
- **Options:** (a) one output emitting `{ open, reason }`; (b) a function input; (c) `openChange: boolean` plus a
  second output with the reason.
- **Choice and why:** (c), `closeRequest` emitting `{ reason }` immediately before `openChange`. It is idiomatic and
  keeps two-way binding. A consumer who needs only the reason binds `closeRequest`.
- **Decided by the suite?** No: the adapter joins them, which any of the options would allow.
- **Would another implementer plausibly choose differently?** Yes; all three are defensible.
- **Suggested spec fix:** say that a framework may deliver the arguments of a callback through more than one event.

## NG-03 Callbacks whose presence or return value matters

- **Where:** §8 Dirty Inactivity "enabled while `dirtyInactivityMs` is a positive finite number and
  `onDirtyInactivity` is provided"; §8 #4/#5 "`onCloseStart` not provided / provided".
- **Question:** Angular events are outputs, which cannot report whether anyone listens and cannot return a value.
- **Kind:** Angular-specific mapping.
- **Options:** (a) function inputs; (b) outputs carrying a `respond()` object plus a separate boolean to enable.
- **Choice and why:** (a) `submitHandler`, `closeStartHandler`, `dirtyInactivityHandler`. Presence and return value
  work as written. Cost: handlers are not Angular events and get no `this`.
- **Decided by the suite?** No.
- **Would another implementer plausibly choose differently?** Yes, in names and in using `respond()` objects.
- **Suggested spec fix:** Appendix K's note on presence-sensitive callbacks applies to any event system; move it to
  §4.

## NG-04 `title` collides with the global HTML attribute

- **Where:** §4 "`title?: string // default header title`"; Appendix K "Do not reuse the global `title` attribute".
- **Question:** on an Angular component, `title="x"` also leaves a `title` attribute on the host, which shows a
  tooltip. Rename, or keep the name?
- **Kind:** Angular-specific mapping.
- **Options:** (a) `formTitle`; (b) `title` with the host attribute removed by a host binding.
- **Choice and why:** (b). The spec's name stays, and the host binding removes the tooltip. Appendix K's advice is
  for custom elements, where removing it would fight the property.
- **Decided by the suite?** No.
- **Would another implementer plausibly choose differently?** Yes, following Appendix K.
- **Suggested spec fix:** mention in §4 that frameworks whose components have a host element should avoid the
  tooltip.

## NG-05 `undefined` versus omitted

- **Where:** §4 "Default Values"; adapter contract "Do not add defaults for omitted props".
- **Question:** an Angular template binding always passes something, so `[debounceMs]="value"` passes `undefined`.
  Is that "not given"?
- **Kind:** Angular-specific mapping.
- **Options:** (a) `undefined` means the default; (b) only an unbound input gets the default, and the adapter builds
  bindings dynamically.
- **Choice and why:** (a), matching how the spec writes `?:` properties and how `mobilePosition` is "not given".
- **Decided by the suite?** In effect yes: `FCS-4-default-debounce` and the other default tests would fail under a
  naive adapter without it.
- **Would another implementer plausibly choose differently?** Unlikely.
- **Suggested spec fix:** "A property whose value is `undefined` is treated as not given."

## NG-06 Escape while a popover is open but focus is elsewhere

- **Where:** §8 Escape Key "or the event comes from an open popover or a nested dialog inside the container".
- **Question:** an `popover="auto"` inside the content is open and focus is on its invoker button. The platform
  would close the popover on Escape, but the event does not "come from" the popover.
- **Kind:** spec gap.
- **Options:** (a) follow the wording: it is a close request, and the popover stays open because the default is
  prevented; (b) treat any open auto popover or nested dialog in the container as consuming Escape.
- **Choice and why:** (b), for open auto popovers only: the platform spends the key press on them wherever focus is,
  so closing the container instead would be wrong. A nested dialog counts only when the event comes from it, because
  a non-modal one does not close on Escape and would otherwise block the container for as long as it is open.
- **Decided by the suite?** No. `from an open popover in the content` focuses inside a manual popover.
- **Would another implementer plausibly choose differently?** Yes, the literal text gives (a).
- **Suggested spec fix:** add "or an `auto` popover inside the container is open".

## NG-07 When `closeOnSuccess` is read

- **Where:** §8 #8 "Interpreted as `success`, and `closeOnSuccess=true`"; Dirty Tracking "MAY defer the capture …
  In #8, the call to `onOpenChange` follows the capture".
- **Question:** if the consumer changes `closeOnSuccess` in the render that the deferred capture waits for, which
  value counts?
- **Kind:** spec unclear wording.
- **Options:** value at settlement; value at capture.
- **Choice and why:** at settlement, when the transition's condition is evaluated.
- **Decided by the suite?** No.
- **Would another implementer plausibly choose differently?** Yes, reading it after the capture is as easy.
- **Suggested spec fix:** "Conditions of #8 and #9 are evaluated at settlement."

## NG-08 A deferred `resetDirtyBaseline()` capture overtaken by a transition

- **Where:** §8 Dirty Tracking "takes effect in `idle` and `confirmingClose` … An implementation MAY defer the
  capture". The skip rule is stated only for the success recapture.
- **Question:** called in `idle`, then the form is submitted (or closed, or restarted) before the deferred capture.
- **Kind:** spec gap.
- **Options:** capture anyway; skip unless the container is still in `idle` or `confirmingClose` of the same opening
  and no submission has started.
- **Choice and why:** skip, matching "ignore it in `submitting`, where the submission's outcome determines the
  baseline".
- **Decided by the suite?** No.
- **Would another implementer plausibly choose differently?** Yes.
- **Suggested spec fix:** apply the success recapture's skip rule to every deferred capture.

## NG-09 Focus held by an inline container during a submission

- **Where:** §8 Editing During Submission "If preventing edits removes focus from the focused element, a positioned
  container MUST keep focus within the container"; §8.1 Focus on Restart "This includes focus that the container
  element holds because edits are prevented during a submission".
- **Question:** may an inline container also hold focus, and should it?
- **Kind:** spec gap.
- **Options:** (a) leave focus to fall to `<body>`; (b) hold it on the inline wrapper, given `tabindex="-1"` only
  while holding.
- **Choice and why:** (b). One behaviour for all positions, keyboard users keep their place, restoration is the
  same, and a position change during a submission has one case to handle.
- **Decided by the suite?** No: both pass; (a) skips `held during a submission, inline`.
- **Would another implementer plausibly choose differently?** Yes.
- **Suggested spec fix:** say that an inline container MAY hold focus.

*Entries NG-10 onwards: written after the implementation pass, not at the moment of the guess, which the brief asks
for. The choices were made while designing or writing the code named in each; the wording is reconstructed.*

## NG-10 Platform-dispatched `change` events during a position change

- **Where:** §10.1 "Preserve … a running inactivity timer"; §8 Dirty Inactivity "on each observable value change … A
  position change neither stops nor restarts the timer"; Dirty Tracking "an `input`, `change`, or `reset` event
  dispatched within the container's `<form>`".
- **Question:** moving or re-showing the form can blur an edited field, and the browser may then dispatch `change`.
  By definition that is an observable value change, which would restart the timer.
- **Kind:** spec gap.
- **Options:** treat it literally; ignore events dispatched while the container is rearranging itself.
- **Choice and why:** ignore them. The position change rule is the more specific one.
- **Decided by the suite?** No: the suite's edits are made by script, which causes no such `change`.
- **Would another implementer plausibly choose differently?** Yes; many would not notice the interaction.
- **Suggested spec fix:** "Events that a position change itself causes are not value changes."

## NG-11 `restart()` before the opening has rendered

- **Where:** §8 #14 "Perform the actions of #1 … except moving focus"; #1 "Move focus (§8.1, Accessibility)", which
  an implementation can only do after rendering.
- **Question:** a restart arrives after #1 was applied but before its focus move happened.
- **Kind:** spec gap.
- **Options:** the restart replaces the pending work, including the focus move; the opening's focus move still
  happens.
- **Choice and why:** it still happens; #14 excludes making a new move, not completing the opening's.
- **Decided by the suite?** No.
- **Would another implementer plausibly choose differently?** Only by accident.
- **Suggested spec fix:** none needed beyond noting that #1's actions can complete after a render.

## NG-12 Submitting before the opening baseline is captured

- **Where:** §8 Dirty Tracking "the set of form values … captured when the container enters `idle` … after its
  content has rendered".
- **Question:** script calls `requestSubmit()` between the opening and the capture. Is the capture still due once the
  container has left `idle`?
- **Kind:** spec gap.
- **Options:** skip it, as for a deferred success recapture; take it anyway.
- **Choice and why:** take it. Skipping would leave the opening with no baseline and `isDirty` stuck at `false`.
- **Decided by the suite?** No.
- **Would another implementer plausibly choose differently?** Yes.
- **Suggested spec fix:** say that the opening capture is never skipped while the opening lasts.

## NG-13 Restoring focus when the user has left during a submission

- **Where:** §8 Editing During Submission "When the container returns to `idle`, it SHOULD restore focus to that
  element."
- **Question:** the user has since moved elsewhere (possible beside an inline container, including to nothing).
- **Kind:** spec gap.
- **Options:** always restore; restore only if the container still holds focus, or, in a modal, if focus was merely
  lost.
- **Choice and why:** the second, in line with "A restart MUST NOT move focus that is outside the container" and the
  focus return rule's "unless focus has meanwhile moved".
- **Decided by the suite?** No (`FCS-8-edit-focus-restore` uses a modal with focus untouched).
- **Would another implementer plausibly choose differently?** Yes.
- **Suggested spec fix:** add "unless focus has meanwhile moved outside the container".

## NG-14 The label that identifies a field

- **Where:** §6 "each identified with its field (for example by the field's label, or by its name if no label is
  available)".
- **Question:** which label for a checkbox or radio group, where each control's label names an option? What of a
  label wrapping a `<select>`, whose text includes the options? Of a name with no control?
- **Kind:** spec unclear wording.
- **Options:** first control's label; the group's `<legend>`; the name.
- **Choice and why:** for several controls of one name, the legend of a fieldset holding them all, else the name. For
  one control: `aria-labelledby`, `aria-label`, its `<label>` without the text of controls inside it, else the name.
  The label is read when the result arrives.
- **Decided by the suite?** Partly: `FCS-6-default-field-messages` covers one wrapping label and one unlabelled
  input.
- **Would another implementer plausibly choose differently?** Yes.
- **Suggested spec fix:** say that for a group, an option's own label does not identify the field.

## NG-15 An `error` result with no messages

- **Where:** §6 "An `error` result without `errors` is treated as having `errors: {}`"; "implementations MUST render
  … every message".
- **Question:** the default notifications then show nothing, and the user cannot tell the submission failed.
- **Kind:** spec gap.
- **Options:** show nothing (but a retry control if retryable); show the generic failure text.
- **Choice and why:** nothing. The spec lists what to render, and an invented message would differ between
  implementations.
- **Decided by the suite?** No.
- **Would another implementer plausibly choose differently?** Yes.
- **Suggested spec fix:** require a generic message when an `error` result carries none.

## NG-16 "Reactive forms integration"

- **Where:** §10.1 "Implementations SHOULD follow their framework's conventions … **Angular**: Signal-based state,
  reactive forms integration"; §6 "An implementation that integrates a form library MAY pass that library's values
  instead."
- **Question:** does the SHOULD require the container to read and observe Angular forms, when §6 makes library
  integration optional?
- **Kind:** spec unclear wording.
- **Options:** (a) integrate, taking values from a `FormGroup`; (b) keep the DOM as the source and make sure reactive
  forms work inside the content slot.
- **Choice and why:** (b). A second value source changes submit data and dirty tracking, and §6 calls it optional.
  Recorded in `CONFORMANCE.md` as a partly followed SHOULD.
- **Decided by the suite?** No (manual).
- **Would another implementer plausibly choose differently?** Yes, very plausibly.
- **Suggested spec fix:** say whether the framework list is illustrative, and what "integration" requires.

## NG-17 "Outside interaction"

- **Where:** §4 "Pointer interaction outside the container, such as a backdrop click"; §8 "Whether outside
  interaction issues a close request is implementation-defined."
- **Question:** is a drag that starts inside and ends on the backdrop an outside interaction? A secondary button?
- **Kind:** spec gap.
- **Options:** pointer down outside; any click on the backdrop; primary press and release both outside.
- **Choice and why:** the last, so that selecting text and releasing outside never closes the form.
- **Decided by the suite?** No.
- **Would another implementer plausibly choose differently?** Yes.
- **Suggested spec fix:** none needed; it is declared implementation-defined.

## NG-18 Re-running slot renderers as "a consumer's re-render"

- **Where:** suite README: "`update(changes)` … re-run the slot renderers as a consumer's re-render would" and "Call
  the renderer during rendering so that it re-runs when the data changes."
- **Question:** Angular has no component-wide re-render, and a renderer that returns new objects cannot be called in
  a template binding (the development-mode check reports a changed value).
- **Kind:** suite limitation for Angular.
- **Options:** a render-version signal bumped by `update`, read by a test directive that calls the renderer when its
  inputs change; a pipe.
- **Choice and why:** the directive (D-13). It also has to build the DOM imperatively, since templates cannot create
  arbitrary tags. So no `NodeSpec` content passes through Angular templates, and the suite says nothing about
  Angular components or `ControlValueAccessor`s inside slots; `tests/unit/` covers some of that.
- **Decided by the suite?** The adapter contract forces some such mechanism.
- **Would another implementer plausibly choose differently?** In the mechanism, yes.
- **Suggested spec fix:** none (suite note).

## NG-19 What Angular itself defers

- **Where:** §8 Dirty Tracking "Content has rendered when the implementation's own pending renders have been applied.
  For content that renders, or sets its values, later than that, consumers call `resetDirtyBaseline()`"; and the
  success recapture "MUST include every value change the consumer made before the settlement, including changes the
  framework has not yet written to the DOM".
- **Question:** `NgModel` writes its value in a microtask after change detection. Is that the framework's pending
  write, or content that sets its values later?
- **Kind:** Angular-specific mapping.
- **Options:** capture right after rendering and tell template-driven consumers to reset; wait one more microtask.
- **Choice and why:** wait. It keeps `[(ngModel)]` forms clean on opening, and success and reset captures need it
  anyway.
- **Decided by the suite?** No (see NG-18); `tests/unit/angular-api.spec.ts` checks all three captures.
- **Would another implementer plausibly choose differently?** Yes, and template-driven forms would then open dirty.
- **Suggested spec fix:** say that writes the framework itself defers count as its pending renders.

## Clear, but hard to find or easy to misread

- **Any form event is a value change.** §8 defines observable value changes as events, so a `change` after an `input`,
  or input in an unnamed search box inside the form, restarts the inactivity timer although no submit data changed.
- **`isDirty` while closed.** §8 requires it to be current "in every open state" and #1 resets it; after closing it
  keeps its last value. `FCS-8-reset-baseline-ignored (once closed)` relies on that only in that a reset changes
  nothing.
- **The §8 states table footnote** carries a rule (`isSubmitting` stays `true` through `closing`) that is easy to
  miss; it is repeated under Submission Tracking.
- **Escape that is not a close request must also not close natively.** The sentence after the bullet list in §8
  Escape Key, and the `<dialog>` note under Ignored Events, matter more than their placement suggests.
- **`lazy=false` obliges nothing** (§4, §9): never rendering early satisfies both values.
- **`retryable` and exceptions:** the interpreted result of a throw is spelled out without `retryable`, so no retry is
  offered for a network failure that throws.
- **Slot data "actions"** are defined in §7 but listed again in §11; `restart` and `retry` are easy to omit if only
  §7's consumer paragraph is read.

## Access incidents

1. **Commit subjects injected at session start.** The session's automatic context included a git status snapshot with
   the five latest commit subjects. Besides the brief's own commit, they read: "docs(spec): bump to 0.9.0 and focus
   the migration guide", "docs(conformance): update the test counts", "docs: sync the consumer copies" and
   "feat(reference): Lit restart while open". This is git history that was not requested. No command was run to get
   more. What it reveals (that a Lit reference exists and supports restart) is also stated by the allowed
   conformance README and spec, so it influenced nothing.
2. **Reference behaviour described in an allowed file (not a breach, noted for the auditor).**
   `src/conformance/README.md`, "Known reference deviations", says the references' edge positions are overlays and
   that the Lit inline container does not hold focus during a submission. The links to reference code were not
   followed. Both points concern choices made here (D-08, NG-09); each was decided from the spec text, and the
   reasons are recorded.
3. **`git log --oneline` was run twice**, to confirm new commits (`-6` and `-3`). The brief does not list `git log`
   among the permitted commands. The output was this work's own commit subjects and the brief's commit
   ("chore(angular): clean-room brief"). No patches, other branches or earlier history were shown.
4. **Other activity outside the repository files (nothing forbidden).** Type checking, builds and tests
   read `node_modules` inside `src/angular/` and `src/conformance/`. Version lookups used the public npm registry
   (`pnpm view` of Angular, Analog, Vitest and ng-packagr). A search with the `modern-web-guidance` tool was
   attempted early on and denied by the session's permission classifier; nothing was run or retrieved. The session
   memory index showed no entries, and no memory files were opened.
