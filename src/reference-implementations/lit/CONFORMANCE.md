# Conformance statement

## 1. Statement

`<fcs-form-container>` (`@form-container-spec/lit` 0.1.0) claims conformance to the Form Container
Specification v0.9.0 for the **implementation** class (§1.2): it satisfies the MUST and MUST NOT
requirements addressed to implementations in §3–§11, as shown by the automated runs and the
attestations below. Where the text allows more than one reading, the claim holds for the readings in
section 5.

Verified in Chromium only (Playwright 1.65.1), on Windows 11. No testing with a screen reader or on a
mobile device was done.

## 2. Automated requirements

Run in `src/reference-implementations/lit/`. Results of 2026-12-04, for v0.9.0, with custom form values (§6). [RUN-LOG.md](RUN-LOG.md) records the v0.2.0 clean-room runs.

| Run | Command | Passed | Failed | Skipped |
| --- | --- | --- | --- | --- |
| MUST (blocking) | `pnpm test:conformance` | 418 | 0 | 41 |
| SHOULD (advisory) | `pnpm test:conformance:advisory` | 36 | 0 | 423 |

Skips:

- MUST run: 37 SHOULD-level tests (level not selected) and 4 `FCS-10-non-blocking` tests (left, right,
  top, bottom). The adapter reports every edge position as an overlay.
- SHOULD run: the 418 MUST-level tests, the same 4 non-blocking tests, and one
  `FCS-8.1-restart-focus-default` test (held during a submission, inline): this inline container does
  not hold focus while submitting, so a restart then removes no focus from it.

Own tests: `pnpm test` (182 passed) and `pnpm typecheck` (strict, no errors).

## 3. Manual requirements

Test paths are relative to `tests/`.

| ID | Level | Requirement | Attestation |
| --- | --- | --- | --- |
| `FCS-4-default-lazy` | MUST | `lazy` defaults to `false`, which permits rendering content before the first opening | `component/structure.test.ts`, "renders content while closed without lazy": a container mounted closed has its content controls in the DOM, hidden. |
| `FCS-7-standard-patterns` | MUST | State is exposed through the framework's standard patterns | Read-only element properties `isDirty`, `isSubmitting`, `submitResult`, methods for the actions, an `fcs-state-change` event, and Lit render-function arguments for slots. `component/behaviour.test.ts`, "announces state changes and close requests as events". See A-26. |
| `FCS-7-react-to-changes` | SHOULD | The consumer can react to state changes | The `fcs-state-change` event. |
| `FCS-8-capture-before-input` | SHOULD | A deferred capture runs before further user input | The capture awaits the element's update and the `updateComplete` of custom elements in the content: microtasks with native content. A custom element with a slower update leaves a window (A-17). |
| `FCS-8-library-api-changes` | MUST | Changes through the implementation's API are observed | `notifyValueChange()` is the element's only API that reports a value change; the conformance suite tests it under `FCS-8-notify-observable`, and `component/values.test.ts`, "notifyValueChange makes the form dirty, and clean again on revert". |
| `FCS-6-values-document-support` | SHOULD | An implementation without custom form values says so | Does not apply: custom form values are supported (`getValues`, `valuesEqual`, `notifyValueChange()`), tested by the conformance `values` suite and `component/values.test.ts`. The element has no change detection of its own (§8 MAY): changes are reported with `notifyValueChange()` or an `input` event. |
| `FCS-8-recapture-skipped` | MUST | A deferred capture is skipped once the container has moved on | `unit/machine.test.ts`, "skips the deferred capture once idle has been left" and "…once another submission started": neither the capture nor `onOpenChange` happens. |
| `FCS-5-mixed-warning` | SHOULD | Mixed positions warn during development | `console.warn` once per `mobilePosition` value when the two kinds are mixed (`FcsFormContainer.effectivePosition`). The warning is not removed from production builds; the package has no build-mode switch. The fallback itself is tested in `unit/position.test.ts`. |
| `FCS-8.1-non-landmark-elements` | SHOULD | Regions are rendered as non-landmark elements | All four regions are `<div>` elements (`#surfaceTemplate` in `src/form-container.ts`). |
| `FCS-10-inline-practices` | SHOULD | Inline containers follow form accessibility practices | Native `<form>` named by the title heading (a `form` landmark), native heading, native buttons, no focus trap, document reading order, a polite status region. Field labelling is the consumer's content. |
| `FCS-10.1-framework-conventions` | SHOULD | The implementation follows framework conventions | Reactive properties and attributes, Lit templates and directives, `updateComplete` covering post-render work, custom events. Departure from custom-element habit: light DOM and render functions instead of `<slot>` (A-04). |

## 4. Deviations

No SHOULD requirement is deliberately unfollowed and every §4 default is honoured. Limits on how two
of them are met:

- **Focus restore after submission** (§8): focus returns only if it is still where the container parked
  it (or on `body`). If the user moved to another control during the submission, it stays there.
- **Focus return on close** (§8.1): focus returns to the opener only if it is still inside the container
  or on `body`, so that focus the consumer moved is not taken back.

Known limits that no requirement forbids:

- `inert` hides locked content from assistive technology during submission, as §8 notes (A-21). The
  notifications region is not made inert.
- `isDirty` is not updated by DOM changes that dispatch no event (A-20).
- Edits made while `onCloseStart` is pending are discarded if it allows the close, as transition #6
  specifies (A-15).

## 5. Interpretations

| Topic | Reading chosen | Log |
| --- | --- | --- |
| Invalid position | Keep the last valid value, else `center`; warn | [A-01](AMBIGUITY-LOG.md) |
| Blank title | Same as unset | A-02 |
| Title property | `formTitle` / `form-title` | A-03 |
| Slots | Render functions, light DOM | A-04, A-05 |
| Unrecognised submit result | `null` is success; other values are errors | A-06 |
| Synchronous result | Settles during the submit event | A-07 |
| Data collection order | Before any state change is announced | A-08 |
| "Content has rendered" | Own update plus content `updateComplete` | A-09, A-18 |
| Discarding values | Content is re-created on later openings and on restarts | A-10 |
| Closed inline container | Present but `hidden` | A-11 |
| `closing` | Always asynchronous; dialog stays modal | A-12 |
| `open` toggled in one task | Each assignment is an event | A-13 |
| `onDirtyChange` on reopening | `false` at once if `true` was last reported (decided in v0.9.0) | A-14 |
| Edits while confirming | Follow the table | A-15 |
| Stale close answer | Ignored by request identity | A-16 |
| Controls linked by `form=` | Tracked and locked, although consumers must place them in `content` | A-19, A-21 |
| Unannounced DOM changes | Not observed | A-20 |
| Consumer changes `position` | Treated like a responsive change | A-22 |
| Nothing focusable in content | Focus the dialog, even if the footer has buttons | A-23 |
| Opener | Focused element at opening | A-24 |
| Element moved | Not an unmount | A-25 |
| Keyless platform close | Swallowed | A-29 |
| Escape handled by content | Not a close request | A-30 |
| Outside interaction | Backdrop press and release requests `outside` | A-31 |
| Focus trap | Native modality plus Tab wrap | A-32, A-46 |
| Retry | Submits the form again through `retry()` (§7, v0.9.0) | A-33 |
| Field label | Legend for groups, then ARIA name, label, name | A-34 |
| Constraint validation | Native (no `novalidate`) | A-38 |
| `lazy` | Defers every consumer slot | A-39 |

All entries are in [AMBIGUITY-LOG.md](AMBIGUITY-LOG.md).

## 6. Not implemented (optional features)

- Non-blocking rendering of edge positions (§10): all are overlays.
- `alertdialog` role (§10).
- A title component for header slots (§8.1); `titleId` is provided instead.
- A dedicated content component such as `FormContainerContent` (§8.1).
- Use of `allowOverride` (§6).
- A default header close control (§8.1).
