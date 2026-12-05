# Form Container Specification (FCS)

- **Status:** Draft  
- **Version:** 0.9.0
- **Created by:** Richard Russoniello, 2025

---

## 1. Purpose

This specification defines a standardized interface for form containers in web applications that unifies modal dialogs, sidebars, drawers, and inline forms under a single positioning-based API. It specifies form lifecycle management, submission contracts, and positioning behavior to ensure consistency across implementations.

## 1.1. What This Is & What This Is Not

### ✅ What This Is

- **Form‑first architecture:** The form is the primary concern; containers are abstracted, interchangeable shells.
- **Unified form container interface:** Consolidates modal, sidebar, drawer, and inline patterns.
- **Positioning-based abstraction:** Container presentation is determined by spatial placement.
- **Form lifecycle contract:** Standardizes submission, state management, and closure behavior.
- **Framework-agnostic web specification:** Ensures consistent form behavior across implementations in any web UI framework, such as React, Vue, Svelte, Angular, or Web Components.
- **LLM-friendly contracts:** An LLM that generates a form uses a component whose lifecycle, accessibility, and submission behavior are already specified and tested, so it does not have to build that behavior, or forget to. The same small API applies to every position and framework.

### 🚫 What This Is Not

- **Visual design specification:** Does not define styling or theming.
- **Complete form solution:** Not focused on fields, validation, or data management.
- **Animation specification:** Does not specify transition timing or motion design.
- **Rigid positioning specification:** Does not require pixel-perfect positioning.
- **Single-framework solution:** Not tied to any specific web UI framework.
- **Native platform specification:** Does not define behavior for native UI platforms, such as WinUI, iOS, or Android, or for frameworks that render to them, such as React Native or Flutter.
- **Container‑first bias:** Does not prioritize container type over form behavior.

### Framework-Agnostic Contract, Framework-Specific Implementation

This specification targets the web platform. Its requirements are stated in terms of web platform features: the HTML `<form>` and `<dialog>` elements, `FormData`, DOM events, focus, and WAI-ARIA. They therefore hold for any web UI framework. Within that platform, it defines behavioral contracts that work across frameworks:

- **Contract**: `onSubmit` callback, `isDirty` state exposure, position-based presentation hints
- **Implementation**: Framework-specific components that honor the contract (React components, Vue composables, Svelte runes, custom elements, etc.). [Appendix K](appendices/K-custom-elements.md) describes how the contract maps onto custom elements.

### Implementation Flexibility Within Behavioral Boundaries

Implementations have freedom to:
- ✅ Choose visual design, animations, styling
- ✅ Adapt positions for responsive breakpoints  
- ✅ Map positions to their design system's components
- ✅ Add framework-specific developer experience features

Implementations must preserve (defined normatively in §3–§8):
- Consistent form lifecycle (open → dirty → submit → close)
- Reliable state exposure (`isDirty`, `isSubmitting`)
- Position-to-pattern mapping expectations
- Submission contract compatibility

## 1.2. Conformance

The key words "MUST", "MUST NOT", "REQUIRED", "SHALL", "SHALL NOT", "SHOULD", "SHOULD NOT", "RECOMMENDED", "NOT RECOMMENDED", "MAY", and "OPTIONAL" in this document are to be interpreted as described in BCP 14 ([RFC 2119](https://www.rfc-editor.org/rfc/rfc2119), [RFC 8174](https://www.rfc-editor.org/rfc/rfc8174)) when, and only when, they appear in all capitals, as shown here.

### Conformance Classes

This specification places requirements on two classes:

- **Implementation**: a component or library that renders a form container in a web page, for example a `FormContainer` component for a particular web framework.
- **Consumer**: application code that uses an implementation.

A requirement applies to implementations unless its subject is explicitly "consumers" or "the consumer".

### Conforming Implementations

An implementation conforms to this version of the specification if it satisfies every MUST and MUST NOT requirement addressed to implementations in §3–§11. An implementation that does not follow a SHOULD requirement SHOULD document the deviation and its reason.

### Conforming Consumers

A consumer conforms if it satisfies every requirement addressed to consumers. When a consumer violates a consumer requirement, the resulting behavior is undefined. Implementations are not required to detect the violation.

### Normative and Informative Content

- §3–§12 are normative, except for examples, notes, and content explicitly labeled illustrative.
- §1, §1.1, and §2 are informative.
- All appendices are informative. Where an appendix differs from this document, this document governs.

---

## 2. Scope

- **In Scope:** Form container positioning, form lifecycle management, submission contracts, state exposure, responsive behavior, and footer placement control, for form containers rendered in the DOM of a web browser.
- **Out of Scope:** Visual styling, form validation, field components, backend integration, animation specifications, and native (non-web) UI platforms.

---

## 3. Position-Based Containers

Form containers MUST expose a single `position` property that determines both spatial placement and container behavior. Each position MUST map to an implementation specific container pattern.

The `position` property MUST accept only the following six values: 

- **center** — Container positioned centrally, is typically implemented as a modal dialog
- **left** — Container anchored to left edge, is typically implemented as a left sidebar
- **right** — Container anchored to right edge, is typically implemented as a right sidebar
- **top** — Container anchored to top edge, is typically implemented as a top drawer
- **bottom** — Container anchored to bottom edge, is typically implemented as a bottom drawer
- **inline** — Container embedded within content flow, is typically implemented as an inline form

### Position-to-Pattern Mapping

 Implementations MUST support all six positions and map each to its corresponding container pattern as described. Custom or additional position values are NOT permitted. Any value outside this set MUST be rejected or ignored by implementations. An implementation that ignores an invalid `position` MUST keep the last valid value, or use `center` if there has been none. An invalid `mobilePosition` MUST be treated as not given.

| Position | Common Implementation | Typical Use Case                        |
| -------- | --------------------- | --------------------------------------- |
| `center` | Modal Dialog          | Settings, confirmations, creation forms |
| `left`   | Left Sidebar          | Navigation panels, filter forms         |
| `right`  | Right Sidebar         | Details panels, edit forms              |
| `top`    | Top Drawer            | Notification forms, quick actions       |
| `bottom` | Bottom Drawer         | Mobile forms, filter panels             |
| `inline` | Inline Form           | Edit-in-place, embedded forms           |

> **Note:** The "Common" and "Typical Use Case" column provides illustrative examples and is not prescriptive. Implementations may support additional use cases as appropriate.

---

## 4. API Contract

### Core Interface

```typescript
type CloseReason = 'cancel' | 'escape' | 'outside' | 'close-button' | 'success'

interface FormContainerProps {
  // Positioning (required)
  position: 'top' | 'bottom' | 'left' | 'right' | 'center' | 'inline'
  open: boolean
  onOpenChange: (open: boolean, details?: { reason: CloseReason }) => void
  onSubmit: (
    data: Record<string, any>,
    details: SubmitDetails, // §6, Submit Details
  ) => void | SubmitResult | Promise<void | SubmitResult>

  title?: string // default header title (see §8.1, Header Region)
  formKey?: string | number // default: undefined (§8, #14)

  // Responsive positioning (optional)
  mobilePosition?: 'top' | 'bottom' | 'left' | 'right' | 'center' | 'inline' // default: derived from `position` (see §5)

  // Footer placement (optional)
  footerPlacement?: 'insideForm' | 'outsideForm' // default: 'insideForm'

  // Form behavior (optional)
  closeOnSuccess?: boolean // default: true
  preventCloseWhenDirty?: boolean // default: false
  dirtyInactivityMs?: number // default: undefined (off)

  // Custom form values (optional feature; §6, Custom Form Values)
  getValues?: () => Record<string, unknown> // default: undefined (values come from the <form>)
  valuesEqual?: (baseline: Record<string, unknown>, current: Record<string, unknown>) => boolean // default: undefined (§8 comparison)

  // Event handlers (optional)
  onDirtyChange?: (isDirty: boolean) => void // default: undefined
  onDirtyInactivity?: () => void // default: undefined
  onCloseStart?: (reason: Exclude<CloseReason, 'success'>) => Promise<boolean> | boolean // default: undefined
  onCloseComplete?: () => void // default: undefined

  // Performance hints (optional)
  lazy?: boolean // default: false
  debounceMs?: number // default: 300
}
```

Implementations MAY accept additional framework-specific properties, for example for styling or stacking order. Such properties are not part of this specification.

A framework MAY deliver a callback's arguments through more than one event, for example `onOpenChange`'s `open` and `reason`. A callback whose presence or return value matters (`onSubmit`, `onCloseStart`, `onDirtyInactivity`, `getValues`, `valuesEqual`) MUST be expressed in a way that lets the container tell whether it was provided and read what it returns: a function-valued property, or an equivalent. An event that cannot report listeners or return a value does not satisfy this. A component whose host element has a global `title` attribute or property, such as a custom element, SHOULD NOT reuse it for the container's title, because it shows a tooltip over the element.

### Default Values

| Property                | Default Value | Description                                                     |
| ----------------------- | ------------- | --------------------------------------------------------------- |
| `closeOnSuccess`        | `true`        | Automatically closes container after successful form submission |
| `preventCloseWhenDirty` | `false`       | Allows closing container with unsaved changes                   |
| `dirtyInactivityMs`     | `undefined`   | Dirty inactivity notifications are off (§8, Dirty Inactivity)   |
| `lazy`                  | `false`       | Content MAY be rendered before the first opening (§9)           |
| `debounceMs`            | `300`         | Debounce duration for dirty state change notifications         |
| `title`                 | `"Form"`      | Default header title, or its equivalent in the user's language |
| `formKey`               | `undefined`   | Identifies what the form shows; a change while open restarts the container (§8, #14) |
| `getValues`             | `undefined`   | Form values come from the container's `<form>` (§6, Submit Data) |
| `valuesEqual`           | `undefined`   | Form values are compared as defined in §8, Dirty Tracking        |

`getValues` and `valuesEqual` belong to the optional Custom Form Values feature (§6). An implementation that does not support it does not accept them.

A property whose value is `undefined` is treated as not given, and takes its default.

`open` is controlled by the consumer. The container calls `onOpenChange(false, { reason })` to request closure and never calls `onOpenChange(true)`; see §8, Control Model. `CloseReason` identifies what caused a close request:

| Reason | Cause |
| --- | --- |
| `cancel` | The default footer's cancel button (§8.1), a `requestClose('cancel')` call (§7, Actions), or another control the implementation designates as cancelling |
| `escape` | The Escape key |
| `outside` | Pointer interaction outside the container, such as a backdrop click |
| `close-button` | A close control in the header region, or a `requestClose('close-button')` call |
| `success` | A `success` result with `closeOnSuccess=true` |

---

## 5. Responsive Positioning

The `mobilePosition` property MUST allow configuration of the container’s position for mobile viewports.

### Mobile Breakpoint

- A viewport is **mobile** when its width is strictly less than the mobile breakpoint, and **desktop** otherwise. The breakpoint is measured against the viewport width, not the container's width.
- The default mobile breakpoint is `768px`. Implementations SHOULD use this default and MAY let consumers configure it, for example to match a design system's breakpoints.
- In mobile viewports the container uses its **effective mobile position**: the value of `mobilePosition` if specified, otherwise the default mapping below. In desktop viewports it uses `position`.

### Default Mobile Mappings

When `mobilePosition` is not specified, implementations SHOULD derive the effective mobile position from this table. To keep the desktop position on mobile, consumers set `mobilePosition` equal to `position`.

| Desktop Position | Default Mobile Position | Rationale                           |
| ---------------- | ----------------------- | ----------------------------------- |
| `left`           | `bottom`                | Navigation drawer → bottom sheet    |
| `right`          | `bottom`                | Details panel → bottom drawer       |
| `center`         | `center`                | Modal dialog remains modal          |
| `top`            | `bottom`                | Top drawer → bottom drawer          |
| `bottom`         | `bottom`                | Bottom drawer remains bottom        |
| `inline`         | `inline`                | Inline form remains inline          |

### Position Validation

`inline` and the positioned values (`center`, `left`, `right`, `top`, `bottom`) differ in semantics and focus behavior, so they SHOULD NOT be mixed: when `position` is `inline`, `mobilePosition` is `inline`, and when `position` is a positioned value, `mobilePosition` is also a positioned value. Any positioned value MAY be combined with any other.

When `mobilePosition` mixes the two, implementations SHOULD use the default mobile mapping instead, and SHOULD warn during development.

---

## 6. Submission Contract

### SubmitResult

```typescript
type SubmitResult =
  | { status: 'success'; data?: any }
  | { status: 'error'; errors: ErrorDetails; retryable?: boolean }
  | { status: 'blocked'; reason: string; allowOverride?: boolean }

interface ErrorDetails {
  fields?: Record<string, string> // keyed by control name
  global?: string[]               // messages not tied to a single field
}
```

- **`success`**: The submission completed.
- **`error`**: The submission failed. `errors` carries field-level and global messages. `retryable: true` says that submitting again may succeed, so a retry may be offered (§7, Actions).
- **`blocked`**: The submission was intentionally prevented by business rules. `reason` is a user-presentable explanation.

A submission is in progress for as long as the value returned by `onSubmit` is an unsettled promise and the submission is current (§8, Submission Tracking). That period is exposed as `isSubmitting` (§7). No result value represents "in progress".

### Submit Data

The `data` argument passed to `onSubmit` is the form's current values: the entries that `new FormData(form)` produces for the container's `<form>`, constructed without a submitter, so button names and values are not included. `data` has one key for each entry name:

- If a name has exactly one entry, its value is that entry's value (a string or a `File`).
- If a name has two or more entries, its value is an array of their values, in entry order.
- A name with no entries, such as a group of unchecked checkboxes, has no key.

The shape depends only on the number of entries, not on the controls that produced them. For example, a checkbox group or a `<select multiple>` yields a single value when one option is selected and an array when several are.

When `getValues` is provided, `data` is its value instead (Custom Form Values).

### Custom Form Values

Form values can live outside the DOM, for example in component state or in a form library's instance. Custom form values let the consumer supply them. The feature has three parts:

- the `getValues` property, a **value source** that returns the current form values;
- the `valuesEqual` property, which replaces the comparison of §8, Dirty Tracking;
- the `notifyValueChange()` action (§7, Actions), which reports a value change made through code.

An implementation MAY support custom form values. An implementation that supports them MUST support all three parts. An implementation that does not support them SHOULD say so in its documentation.

When `getValues` is provided:

- "Form values" means the value that `getValues()` returns, wherever this specification uses the term: the submit `data`, the dirty baseline, and every comparison (§8, Dirty Tracking). `data` is that value, as returned.
- Implementations MUST store the dirty baseline as a copy, so that later changes to the returned object cannot change it. Plain objects and arrays are copied recursively; other values, such as `Date` and `File` objects, are kept as they are.
- The value source in effect when the baseline is captured stays in use until the next capture. A change of `getValues` between captures does not change which values the baseline holds, and implementations MAY keep using the previous source until the next capture.
- If `getValues` throws while `data` is collected in #2 (§8), `onSubmit` is not called, and the submission settles at once, interpreted as Throws (Result Handling), so #10 applies. If it throws while `isDirty` is evaluated, `isDirty` is unchanged, and the implementation reports the error, for example to the console. If it throws while the baseline is captured, the baseline is unchanged and the error is reported.
- Native constraint validation still runs on the controls in the `<form>` (§8, Native Submission), whatever the value source.
- Consumers SHOULD make `getValues` return plain data cheaply and synchronously, because it can be called on every observable value change.

An implementation that builds in support for a particular form library MAY do so as a built-in value source: it then behaves as though `getValues` returned that library's values, and all of the above applies.

> **Note:** `valuesEqual` works with or without `getValues`. Without it, both arguments are in the shape of `data` described above.

### Submit Details

```typescript
interface SubmitDetails {
  submitter: HTMLElement | null
}
```

The second argument of `onSubmit` describes how the submission was started:

- `submitter` is the `submitter` of the `submit` event that triggered #2: the activated submit button, the form's default button for implicit submission (the Enter key), or `null` for `requestSubmit()` called without an argument.
- Implementations MUST pass it.
- `data` still excludes the submitter (Submit Data), so dirty tracking is unchanged.

Consumers SHOULD read what they need from `submitter`, such as its `name` and `value`, before their first `await`, because content can be re-created afterwards (§8, Values Between Openings).

> **Note:** Implicit submission uses the first submit button of the form in tree order, so put the action that Enter should trigger first.

### Result Handling

When `onSubmit` returns or its promise settles, implementations MUST interpret the outcome as follows. The resulting state transitions are defined in §8.

| Outcome | Interpreted as | Container behavior |
| --- | --- | --- |
| Returns `undefined` or `null`, or a promise that resolves to either | `{ status: 'success' }` | Same as `success`. |
| `success` | — | Recaptures the dirty baseline, so `isDirty` becomes `false`. If `closeOnSuccess=true`, closes with reason `success`. |
| `error` | — | Remains open. `isDirty` is unchanged. |
| `blocked` | — | Remains open. `isDirty` is unchanged. |
| Throws, or returns a promise that rejects | `{ status: 'error', errors: { global: [message] } }` | Same as `error`. `message` is an implementation-defined, user-presentable string. It SHOULD NOT expose raw exception text. |
| Returns, or resolves to, any other value: not `undefined`, `null`, or an object whose `status` is `success`, `error`, or `blocked` | Treated as Throws | Same as `error`. |

A returned value with a callable `then` method is a promise. Any other returned value is the outcome, and the submission settles immediately. An `error` result without `errors` is treated as having `errors: {}`.

In every case, implementations MUST expose the interpreted result as `submitResult` (§7) so that slot content can render field errors next to their fields.

- When the `notifications` slot is not provided, implementations MUST render the following as text in the notifications region (§8.1): for `error`, every message in `errors.global` and every message in `errors.fields`, each identified with its field (for example by the field's label, or by its name if no label is available; for several controls that share a name, such as radio buttons, the label of the group, for example its `<legend>`, and not an option's label); for `blocked`, `reason`. An `error` result that carries no message renders a short generic failure message, so that the user can tell that the submission failed.
- Consumers that supply a `notifications` slot MUST present every such message as text, either in that slot or next to the field it belongs to.
- Consumers that supply a `notifications` slot SHOULD ensure that assistive technologies are told when a submission results in `error` or `blocked`, including when every message is shown next to a field. For example, they can insert a short summary into the notifications region (§8.1) or move focus to the first invalid field.
- Implementations MUST NOT resubmit on their own.
- If an implementation presents a retry affordance, it MUST present it only for an `error` result with `retryable: true`.
- Activating the retry affordance MUST have the effect of the `retry()` action (§7, Actions).
- The meaning of `allowOverride` is application-defined. Implementations MAY ignore it.

`submitResult` describes the most recent submission, not the current values. Value changes made after that submission settles do not update it. It changes only as the transitions of §8 say: when the next submission starts or settles (#2, #8–#10), on opening (#1, #13), and on a restart (#14).

> **Note:** A consumer that validates as the user types can clear a field's message while `submitResult` still holds it. Such a consumer can supply a `notifications` slot that shows field messages only next to their fields, so that the notifications region does not contradict them.

### Example Usage

```typescript
// Success with data
{ status: 'success', data: { id: 123, name: 'Updated User' } }

// Error with field-specific messages
{
  status: 'error',
  errors: {
    fields: { email: 'Invalid email format' },
    global: ['Network error occurred']
  }
}

// Blocked submission
{ status: 'blocked', reason: 'Insufficient permissions' }
```

### Exception Handling

Implementations MUST handle exceptions and rejections from `onSubmit` as described in Result Handling. Consumers SHOULD catch their own exceptions and return an `error` result with specific messages, rather than relying on the generic message an implementation produces.

---

## 7. State Exposure

Implementations MUST expose these states through their standard state management patterns:

| State          | Type                   | Description                                                                                       |
| -------------- | ---------------------- | ------------------------------------------------------------------------------------------------- |
| `isSubmitting` | `boolean`              | `true` while the current submission is unsettled (§8, Submission Tracking)                        |
| `isDirty`      | `boolean`              | `true` while the form values differ from the dirty baseline (§8, Dirty Tracking)                  |
| `submitResult` | `SubmitResult \| null` | The interpreted result of the most recent submission (§6). `null` after opening or restarting, and while submitting |

Implementations MUST make these states available to slot content (§11) as well as to the consumer. The way a state is exposed SHOULD let the consumer react to its changes, for example through reactive values, callbacks, or events.

### Actions

Implementations MUST expose the following actions to the consumer, through the same patterns, and to slot content (§11):

| Action                 | Description                                                                                                                   |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `resetDirtyBaseline()` | Recaptures the dirty baseline from the current form values, so `isDirty` becomes `false` (§8, Dirty Tracking). For example, call it after loading values into an open container. |
| `requestClose(reason: 'cancel' \| 'close-button')` | Issues a close request with the given reason (§8, Control Model). It is subject to the same guards and transitions as any other close request, and has no effect in `closing` and `closed`. For example, call it from a cancel button in a custom footer. |
| `retry()` | Submits the form again. It takes effect only in `idle`, while `submitResult` is an `error` with `retryable: true`; otherwise it has no effect. For example, call it from a button in a custom `notifications` slot. |
| `restart()` | Starts the container over, as transition #14 (§8). It takes effect in `idle`, `submitting`, and `confirmingClose`, and has no effect in `closing` and `closed`. For example, call it to discard the edits and load the same record again. |
| `notifyValueChange()` | Reports that the form values changed through code (§6, Custom Form Values). It is an observable value change (§8, Dirty Tracking). It takes effect in `idle`, `submitting`, and `confirmingClose`, and has no effect in `closing` and `closed`. Implementations that support custom form values MUST expose it; other implementations do not. For example, call it after a button fills a field held in component state. |

`retry()` submits the form as #2 does, by calling `form.requestSubmit(s)` on the container's `<form>`:

- `s` is the failed submission's submitter (§6, Submit Details) if that element is still connected and is a submit button whose form owner is that form. Otherwise `retry()` calls `form.requestSubmit()` without an argument.
- Constraint validation therefore runs. `data` holds the current values, and the submission is tracked, locked, and interpreted as any other.

---

## 8. Container Lifecycle

This section defines the container's behavior as a state machine. Appendix J illustrates it informatively.

### Control Model

- `open` is controlled by the consumer. The container MUST NOT change its own visibility.
- A **close request** is an expression of intent to close: Cancel, Escape, outside interaction, a header close control, or a `requestClose` call (§7, Actions). Its reason is a `CloseReason` value other than `success`. A close request that passes its guards results in a call to `onOpenChange(false, { reason })`. The consumer applies it by setting `open` to `false`.
- When the consumer sets `open` to `false`, the container MUST close without evaluating close guards. Guards apply only to close requests.
- A successful submission with `closeOnSuccess=true` calls `onOpenChange(false, { reason: 'success' })` without evaluating close guards, because no changes remain unsaved.
- The container MUST NOT call `onOpenChange(true)`.
- Whether outside interaction issues a close request is implementation-defined. If it does, the reason MUST be `outside`.
- For `inline`, `open=true` renders the container in the document flow, and `open=false` removes it from the document flow and the accessibility tree; its content MAY remain in the DOM, hidden. There is no exit transition.

### Escape Key

An Escape key press is not a close request, and implementations MUST NOT issue one for it, when any of the following hold:

- it is part of an input method composition (`isComposing`);
- it is a repeat from a held key (`repeat`);
- content has handled it: a listener has called `preventDefault()` on its `keydown` event, or the event comes from a nested dialog inside the container, or an `auto` popover inside the container is open, wherever focus is, because the platform uses the key press to close it.

The container MUST stay open for such a key press, including where the platform would otherwise close it.

For `inline`, an Escape key press is not a close request.

### States

| State             | `open`  | `isSubmitting` | Meaning                                                    |
| ----------------- | ------- | -------------- | ---------------------------------------------------------- |
| `closed`          | `false` | `false`        | Not shown. Content may be unmounted (§9).                  |
| `idle`            | `true`  | `false`        | Open and accepting input.                                  |
| `submitting`      | `true`  | `true`         | `onSubmit` has been called and has not settled. User edits are prevented (Editing During Submission). |
| `confirmingClose` | `true`  | `false`        | `onCloseStart` has been called and has not answered.       |
| `closing`         | `false` | `false`*       | The exit transition is running.                            |

\* If the container closes during a submission, `isSubmitting` stays `true` until the submission settles or the container reopens, whichever comes first (see Submission Tracking).

### Initial State

When the container mounts, it is in `closed`. If `open` is `true` at mount, transition #1 applies immediately: the dirty baseline is captured, state is initialized, and focus moves as for any other opening. No callback fires because of the mount itself.

### Values Between Openings

Values the user entered during one opening and held by the container or the DOM MUST NOT carry into a later opening, whether it starts from `closed` (#1) or from `closing` (#13), nor past a restart (#14). If the content is still mounted, implementations MUST discard those values before capturing the dirty baseline. Implementations MAY re-create the content to do so; consumers MUST NOT rely on element identity across openings or restarts.

Implementations are not required to reset values that the consumer holds, such as the state behind controlled fields or a form library instance that the consumer owns. Consumers that hold form values SHOULD reset them before the next opening or restart, unless they intend to keep a draft. Consumers that want drafts keep them and supply them as initial values.

### Dirty Tracking

- The **dirty baseline** is the set of form values (§6, Submit Data) captured when the container enters `idle` from `closed` or `closing`, or restarts (#14), after its content has rendered. It is recaptured after a `success` result and when `resetDirtyBaseline()` is called. The capture on entering `idle` from `closed` or `closing`, and the capture of a restart, count as recaptures.
- Content has rendered when the implementation's own pending renders have been applied, including writes that the framework itself defers, such as a forms library setting the control values after a render. For content that renders, or sets its values, later than that, consumers call `resetDirtyBaseline()`.
- The recapture after a `success` result MUST include every value change the consumer made before the settlement, including changes the framework has not yet written to the DOM. An implementation MAY defer the capture until pending renders are applied, including the render that reflects `isSubmitting=false`. In #8, the call to `onOpenChange` follows the capture. If the container has left `idle` or started another submission before a deferred capture happens, the implementation MUST skip the capture and that call. This applies to every deferred capture, including one that `resetDirtyBaseline()` started. The capture on entering `idle` is never skipped while that opening lasts. The conditions of #8 and #9 are evaluated at settlement. A deferred capture SHOULD run before further user input is processed.
- `isDirty` is `true` while the current form values differ from the baseline. In every open state, it MUST update synchronously with each **observable value change**, except as described below for `reset`:
  - an `input`, `change`, or `reset` event dispatched within the container's `<form>`,
  - a value change made through the implementation's API, including a call to `notifyValueChange()` (§7, Actions), or
  - when `getValues` is provided, a change in its values that the implementation detects by its own means, for example through the framework's reactivity. Implementations MAY detect such changes; consumers that need portable behavior call `notifyValueChange()`.
- An event is dispatched within the `<form>` when its composed path includes the form. Custom controls SHOULD dispatch a composed `input` event when their value changes.
- A change that dispatches no event is not an observable value change, for example adding, removing, or disabling a control, or a form-associated custom element calling `setFormValue` without dispatching an event.
- A `reset` event is dispatched before the control values are restored, and it can be canceled. Implementations MUST NOT rely on the values read while the event is being dispatched. Instead, they MUST update `isDirty` in a task queued from the event (for example with `setTimeout(update, 0)`), which runs after any reset has been applied. A microtask is not sufficient: when the user activates a reset button, microtasks can run before the values are restored.
- Values are compared by value. When the form values come from the `<form>`, two sets of form values are equal when they have the same names and each name has equal entries in the same order. Strings are equal when they are identical. Files are equal when their name, size, type, and last-modified time match; their contents need not be read. Any two files with an empty name and a size of zero, which represent a file input with no selection, are equal. This is the **file rule**.
- When `getValues` is provided (§6, Custom Form Values) and `valuesEqual` is not, implementations MUST compare the supplied values by value, as follows. Two values are equal when:

  | Value | Equal when |
  | --- | --- |
  | Primitives | They are the same value under SameValueZero (so `NaN` equals `NaN`, and `0` equals `-0`) |
  | `Date` objects | They have the same time value |
  | `File` objects | They are equal under the file rule |
  | Arrays | They have the same length and equal elements in the same order |
  | Plain objects (prototype `Object.prototype` or `null`) | They have the same own enumerable string keys, and equal values for each key |
  | Anything else | They are the same object |

  Values of different kinds, such as an array and a plain object, are not equal. Implementations SHOULD treat an own key whose value is `undefined` as equal to a missing key, because form state often holds optional fields that way.
- When `valuesEqual` is provided, implementations MUST use it for every comparison of form values, in place of the rules above: `isDirty` is `!valuesEqual(baseline, current)`. The first argument is the dirty baseline and the second the current form values. Without `getValues`, both are in the shape of the submit data (§6, Submit Data).
  - Consumers MUST make `valuesEqual` synchronous, deterministic, and free of side effects, and MUST NOT mutate either argument.
  - If `valuesEqual` throws, implementations MUST treat the values as not equal, so that unsaved work stays protected, and report the error, for example to the console.
- Assigning a control's value directly from script (for example `input.value = 'x'`) dispatches no event, so it is not an observable value change. Implementations are not required to detect it before the next observable value change. Consumers that change values from script SHOULD do so through one of the APIs above, or dispatch an `input` event on the control afterwards.
- `resetDirtyBaseline()` (§7, Actions) recaptures the baseline from the current form values:
  - It takes effect in `idle` and `confirmingClose`. Implementations MUST ignore it in `submitting`, where the submission's outcome determines the baseline (#8–#10), and in `closing` and `closed`.
  - The captured values MUST include every value change the consumer made before the call, including changes the framework has not yet written to the DOM. An implementation MAY defer the capture until pending renders are applied, for example to the next tick. `isDirty` becomes `false` when the capture happens.
  - Consumers that set form values after the container opens, for example values loaded asynchronously into an edit form, SHOULD call `resetDirtyBaseline()` once those values are in place. Otherwise `isDirty` compares against the values present when the container opened.
- `onDirtyChange` is called with the current `isDirty` once `isDirty` has remained unchanged for `debounceMs` milliseconds. It MUST NOT be called with the same value it was last called with. The initial last-notified value is `false`.
- When the baseline is recaptured, any pending `onDirtyChange` notification is cancelled. If the last-notified value was `true`, `onDirtyChange(false)` is called immediately.
- On entering `closing`, any pending `onDirtyChange` notification is cancelled.

### Dirty Inactivity

Dirty inactivity notifies the consumer when the form has unsaved changes and no value has changed for a configured time, for example so that the consumer can remind the user to save. Consumers opt in by providing both `dirtyInactivityMs` and `onDirtyInactivity`.

- Dirty inactivity is **enabled** while `dirtyInactivityMs` is a positive finite number and `onDirtyInactivity` is provided. While it is disabled, implementations MUST NOT call `onDirtyInactivity`.
- While dirty inactivity is enabled, implementations MUST start the **inactivity timer**, or restart it with its full duration if it is running:
  - on each observable value change (Dirty Tracking) in `idle` after which `isDirty` is `true`, including the change that makes the form dirty. For a `reset` event, this happens when `isDirty` is updated, in the queued task;
  - on entering `idle` from `confirmingClose` (#6, #7), or through #10, while `isDirty` is `true`.
- Implementations MUST stop the timer:
  - when `isDirty` becomes `false`, including through a recapture;
  - when the container leaves `idle` (#2, #5, #11);
  - when the container restarts (#14);
  - when dirty inactivity becomes disabled;
  - when the container unmounts.
- A position change neither stops nor restarts the timer (§10.1, Position Changes).
- When the timer has run for `dirtyInactivityMs` milliseconds, implementations MUST stop it and call `onDirtyInactivity()` once, with no arguments. The next call can come only after a later start.
- Implementations MUST NOT call `onDirtyInactivity` earlier than `dirtyInactivityMs` milliseconds after the timer last started. They MAY call it later, for example when the browser throttles timers in a background page.
- A change of `dirtyInactivityMs` that keeps dirty inactivity enabled applies from the next start. A running timer keeps its duration.
- The call has no other effect. It does not change `isDirty`, the form values, `submitResult`, or the state, and it is not a close request.
- The inactivity timer is independent of `debounceMs` and `onDirtyChange`.

> **Note:** Only observable value changes count as activity. Focusing, clicking, scrolling, or pressing a key that changes no value does not restart the timer, so a user who is reading the form counts as inactive. Consumers choose a duration long enough for that. A consumer that wants repeated reminders starts its own timer from `onDirtyInactivity`. In a modal container, UI that `onDirtyInactivity` shows outside the container is inert, so render it inside.

### Transitions

| # | From | Event | Condition | Actions | To |
| --- | --- | --- | --- | --- | --- |
| 1 | `closed` | `open` set to `true` | — | Render content. Apply the effective position (§5). Discard any current submission (Submission Tracking). Set `isSubmitting=false`, `isDirty=false`, and `submitResult=null`. Capture the dirty baseline, which counts as a recapture (Dirty Tracking). Move focus (§8.1, Accessibility). | `idle` |
| 2 | `idle` | Submit (submit button, Enter key, or `requestSubmit()`) | — | Cancel the native submission (Native Submission). Stop the inactivity timer (Dirty Inactivity). Collect `data`. Set `isSubmitting=true` and `submitResult=null`. Call `onSubmit(data, { submitter })` (§6, Submit Details); this call becomes the current submission. | `submitting` |
| 3 | `idle` | Close request | `preventCloseWhenDirty=true` and `isDirty=true` | Reject the request. | `idle` |
| 4 | `idle` | Close request | Not rejected by #3; `onCloseStart` not provided | Call `onOpenChange(false, { reason })`. | `idle`† |
| 5 | `idle` | Close request | Not rejected by #3; `onCloseStart` provided | Stop the inactivity timer. Call `onCloseStart(reason)`. | `confirmingClose` |
| 6 | `confirmingClose` | `onCloseStart` answers | Returns or resolves to any value other than `false` | Start the inactivity timer if `isDirty=true`. Call `onOpenChange(false, { reason })`. | `idle`† |
| 7 | `confirmingClose` | `onCloseStart` answers | Returns or resolves to `false`, throws, or rejects | Start the inactivity timer if `isDirty=true`. | `idle` |
| 8 | `submitting` | Current submission settles | Interpreted as `success`, and `closeOnSuccess=true` | Set `isSubmitting=false` and `submitResult`. Recapture the baseline. Call `onOpenChange(false, { reason: 'success' })`. | `idle`† |
| 9 | `submitting` | Current submission settles | Interpreted as `success`, and `closeOnSuccess=false` | Set `isSubmitting=false` and `submitResult`. Recapture the baseline. | `idle` |
| 10 | `submitting` | Current submission settles | Interpreted as `error` or `blocked` | Set `isSubmitting=false` and `submitResult`. Start the inactivity timer if `isDirty=true`. | `idle` |
| 11 | `idle`, `submitting`, `confirmingClose` | `open` set to `false` | — | Cancel any pending `onDirtyChange`. Stop the inactivity timer. Begin the exit transition. | `closing` |
| 12 | `closing` | Exit transition completes | — | Call `onCloseComplete()`. | `closed` |
| 13 | `closing` | `open` set to `true` | — | Abort the exit transition. Perform the actions of #1, including its recapture. | `idle` |
| 14 | `idle`, `submitting`, `confirmingClose` | `formKey` changes, or `restart()` is called | — | Stop the inactivity timer. Perform the actions of #1, including its recapture, except moving focus (§8.1, Focus on Restart). A focus move that the opening still owes is not cancelled. There is no exit transition, and neither `onOpenChange` nor `onCloseComplete` is called. | `idle` |

† The container stays in `idle` until the consumer sets `open` to `false` (#11). If the consumer leaves `open` as `true`, the container remains open and usable.

Implementations MUST NOT treat events that a restart itself causes, such as a `change` event from a focused field as it is removed, as value changes (Dirty Tracking).

`formKey` values are compared with `Object.is`. A change of `formKey` that coincides with #1 or #13, or that happens in `closing` or `closed`, is not a restart. Like setting `open` to `false`, #14 bypasses the close guards, so consumers SHOULD check `isDirty`, or ask the user, before they change `formKey` while there are unsaved changes.

`onCloseComplete` is always called asynchronously after #11, even when there is no exit transition. Whether a modal container remains modal during `closing` is implementation-defined.

### Native Submission

Implementations MUST cancel the browser's native submission (for example with `event.preventDefault()`) for every `submit` event dispatched on the container's `<form>`, in every state, whether the event triggers #2 or is ignored. Otherwise the browser submits the form itself, which navigates away from or reloads the page.

Unless the form has a `novalidate` attribute or the submitter has `formnovalidate`, the browser runs constraint validation before it dispatches the `submit` event. If a control is invalid, the browser reports it and dispatches no `submit` event, so #2 does not apply and `onSubmit` is not called. Implementations MAY offer a way to turn constraint validation off, for example by setting `novalidate` on the container's `<form>`, for consumers that validate in script.

### Ignored Events

- In `submitting`, `confirmingClose`, and `closing`, implementations MUST ignore submit events. Their native submission is still cancelled (Native Submission).
- In `submitting` and `confirmingClose`, implementations MUST reject close requests.
- When a rejected close request comes from Escape or an outside interaction, implementations MUST prevent the default dismissal, so that the container stays visibly open.
- An `onCloseStart` answer applies only to the call that put the container in its current `confirmingClose`; any other answer MUST be ignored. This includes an answer still pending when the container restarts (#14).

> **Note:** The form stays editable in `confirmingClose`, and #6 does not evaluate #3 again. An `onCloseStart` that shows non-modal UI should check `isDirty` again before it answers.

> **Note:** In a native `<dialog>`, canceling the `cancel` event is not enough. A platform close request, such as a second Escape press without intervening user activation, can be non-cancelable. Calling `preventDefault()` on the Escape `keydown` event blocks the close request that the key press would make. Other platform close requests have no `keydown` event to cancel; where supported, `closedby="none"` stops them from closing the dialog.

### Leaving a Guarded Container

Rejected close requests must not leave the user unable to get out.

- Consumers that set `preventCloseWhenDirty=true` MUST provide a keyboard-operable control that discards the changes and closes the container, for example a "Discard changes" button that sets `open` to `false`. Setting `open` to `false` bypasses the close guards (Control Model).
- Consumers MUST ensure that every promise returned by `onSubmit` settles, for example by applying a timeout and returning an `error` result. Close requests are rejected until it does.

### Editing During Submission

- In `submitting`, implementations MUST prevent the user from changing any value that is part of the submit data (§6, Submit Data), so that no user edit is discarded or treated as saved. Editing MUST be possible again when the container returns to `idle`.
- The method MUST NOT change the submit data or `isDirty`. For example, the `inert` attribute on the content region keeps its values in the form data, whereas disabling the controls removes them. `inert` also hides the content from assistive technologies, so screen reader users cannot review the form while it is applied.
- If preventing edits removes focus from the focused element, a positioned container MUST keep focus within the container. An `inline` container MAY do the same. When the container returns to `idle`, it SHOULD restore focus to that element, unless focus has meanwhile moved outside the container.
- Implementations SHOULD NOT make the notifications region inert, so that its messages stay available to assistive technologies.
- This does not restrict value changes made by the consumer.

### Submission Tracking

Each call to `onSubmit` made by #2 is a **submission**. Implementations MUST track which submission is **current**, for example with a counter captured when `onSubmit` is called and compared when it settles.

- The call made by #2 becomes the current submission.
- On entering `idle` from `closed` or `closing` (#1, #13), and on a restart (#14), any current submission is **discarded**: it is no longer current, and `isSubmitting` is set to `false`. Its settlement is ignored.
- Only the current submission's settlement may apply #8–#10, change `isSubmitting`, or change `submitResult`.

How a settlement is handled depends on whether its submission is current and on the container's state when it arrives:

| Submission | Container state at settlement | Handling |
| --- | --- | --- |
| Current | `submitting` | Apply #8, #9, or #10. |
| Current | `closing` or `closed` (**late settlement**) | Set `isSubmitting=false` if the container is still mounted. Apply no other action from #8–#10. |
| Discarded | Any | Ignore. Do not change any state or call any callback. |

A settlement, current or discarded, MUST NOT throw, including after the container has unmounted.

> **Note:** Discarding a submission does not cancel the consumer's work. The promise returned by `onSubmit` continues to run. Its outcome is simply not applied to the reopened or restarted container.

---

## 8.1. Region Requirements

### Structure

A container consists of the container element, a header region, and exactly one `<form>` element. The `<form>` holds the content and notifications regions. It also holds the footer region, unless `footerPlacement` is `outsideForm`.

```text
container element          dialog (positioned) or a wrapper element (inline)
├─ header region           title heading; optional description and close control
├─ <form id="{formId}">
│  ├─ content region       `content` slot
│  ├─ notifications region `notifications` slot; live region
│  └─ footer region        when footerPlacement = 'insideForm'
└─ footer region           when footerPlacement = 'outsideForm'
```

- Implementations MUST render the header region before the `<form>`. Within the `<form>`, the content and notifications regions MUST precede the footer region when `footerPlacement` is `insideForm`. When it is `outsideForm`, the footer region MUST follow the `<form>`.
- Implementations SHOULD render the notifications region after the content region, as shown. They MAY render it before the content region instead, for example to show a status banner above the fields.
- A slot is absent only when the consumer does not provide it. A provided slot that renders nothing is not absent, so implementations MUST NOT show the corresponding default in its place.
- The `<form>` element MUST have an `id` that is unique within the document, referred to as `formId`.
- The header, content, notifications, and footer regions MUST NOT be exposed as landmarks (for example `banner`, `main`, `region`, or `contentinfo`).
- For inline containers, the labelled `<form>` is exposed as a `form` landmark. For positioned containers, the dialog is not a landmark, and the `<form>` inside it MUST NOT be given an accessible name, so that it is not exposed as one.
- Implementations SHOULD render the regions as non-landmark elements such as `<div>`. They MAY use `<header>`, `<footer>`, or `<section>` only where the element is not exposed as a landmark. For example, a `<header>` or `<footer>` that is not nested inside a sectioning element is exposed as `banner` or `contentinfo`, and dialogs are commonly portaled directly into `<body>`.

### Header Region
- The `header` slot is optional.
- If the `header` slot is absent, implementations MUST render a default header region containing a title heading with non-empty text. Implementations MUST let consumers set that text, through the `title` property (§4) or its idiomatic equivalent. When the consumer does not set it, the text SHOULD be "Form" or its equivalent in the user's language.
- Consumers that use the default header SHOULD set a title that describes the form's topic or purpose. Consumers that supply a `header` slot SHOULD do the same in its heading.
- The container's title MUST be rendered as a native heading element (`<h1>`–`<h6>`). Implementations SHOULD default to `<h2>` and MAY let consumers configure the level. The `role="heading"` and `aria-level` attributes MUST NOT be applied to the header region itself.
- Implementations MUST generate a `titleId` that is unique within the document. The title heading carries `id="{titleId}"`.
- The container MUST reference the title heading by setting `aria-labelledby="{titleId}"`. Positioned containers set it on the dialog element; inline containers set it on the `<form>` element.
- In the default header, implementations MUST render the title heading with `id="{titleId}"`.
- When the `header` slot is provided, the slot content renders the title, so the following apply:
  - Implementations MUST provide `titleId` to the `header` slot (§11). Alternatively, they MAY provide a title component that renders a native heading with `id="{titleId}"`. Implementations that do so MUST still expose `titleId`.
  - Consumers that supply a `header` slot MUST render exactly one native heading element with `id="{titleId}"`, either directly or through the implementation's title component.
- A close control in a consumer-supplied `header` slot SHOULD call `requestClose('close-button')` (§7, Actions). Setting `open` to `false` directly bypasses the close guards (§8, Control Model).

### Content Region
- The content region contains the `content` slot and lies within the `<form>` element.
- Consumers MUST render every control that contributes to the submit data (§6) in the `content` slot. Implementations MAY warn during development about such a control elsewhere.
- Implementations MAY provide a dedicated component, such as `FormContainerContent`, for consumers to render the content region.

### Notifications Region
- The notifications region MUST be present in the DOM, even when empty, whenever the container is open. Assistive technologies announce only content that is inserted into a live region that already exists.
- The notifications region MUST be a polite live region (`role="status"`). Implementations MAY render `error` and `blocked` messages in a nested `role="alert"` element.
- The notifications region contains the `notifications` slot. When that slot is absent, it contains the messages described in §6, Result Handling.

### Footer Region
- The `footer` slot is optional.
- A cancel button in a consumer-supplied `footer` slot SHOULD be a non-submitting button (`type="button"`) that calls `requestClose('cancel')` (§7, Actions). Setting `open` to `false` directly bypasses the close guards (§8, Control Model).
- If the `footer` slot is absent, implementations MUST render a default footer region containing exactly two buttons:
  - A primary **submit button**, which MUST be a submit button (`type="submit"`) for the container's `<form>`.
  - A secondary **cancel button**, which MUST be a non-submitting button (`type="button"`) and MUST issue a close request with reason `cancel` (§8). It does not bypass close guards. A `<button>` without a `type` attribute defaults to `type="submit"`, so omitting it would make the cancel button submit the form.
- Button labels:
  - The submit button's label SHOULD be "Save", and the cancel button's label SHOULD be "Cancel", or their equivalents in the user's language.
  - Implementations MAY let consumers configure the labels.
  - Both labels MUST be non-empty.
- Button order:
  - The order of the two buttons is implementation-defined, for example to follow a platform or design-system convention.
  - Whatever the order, the visual order of the buttons MUST match their DOM order, so that focus order follows what the user sees. Implementations MUST NOT reorder the buttons visually with CSS, such as `flex-direction: row-reverse` or `order`.
- `role="contentinfo"` MUST NOT be applied to the footer region (see Structure).

#### Footer Placement

The `footerPlacement` property controls where the footer region sits relative to the `<form>` element. Both placements keep the footer within the container's boundary.

- **`insideForm`** (default): The footer region MUST be a descendant of the `<form>` element.
- **`outsideForm`**: The footer region MUST be rendered outside the `<form>` element. This supports layouts where the footer stays visible while the form content scrolls. Submit buttons outside the form must reference it through the `form` attribute (`form="{formId}"`). Without that link, clicking them does not submit the form.
  - Implementations MUST set `form="{formId}"` on the default footer's submit button.
  - Implementations MUST provide `formId` to the `footer` slot (§11).
  - Consumers that supply a `footer` slot MUST set `form="{formId}"` on every submit button in it.

### Accessibility
- All regions SHOULD follow ARIA and keyboard navigation best practices.
- The header, content, notifications, and footer regions MUST NOT be added to the tab sequence (no `tabindex` of `0` or greater), except as follows. Interactive elements inside them are focusable as usual.
  - Exception: a region that scrolls and contains no focusable element SHOULD take `tabindex="0"`, so that keyboard users can scroll it.
- When a positioned container opens, it MUST move focus to an element inside the container.
  - By default, it SHOULD focus the element inside the container that the consumer marked with `autofocus` or the framework's equivalent. If there is none, it SHOULD focus the first focusable element in the content region.
  - Implementations MAY let consumers choose a different initial focus target inside the container, such as the least destructive action or a static element at the top of long content.
  - If neither exists, and the consumer has chosen no other target, it MUST focus the container element itself. A container element other than a native `<dialog>` takes `tabindex="-1"` for this purpose. A native `<dialog>` MUST NOT be given a `tabindex` attribute.
- When a positioned container closes, it SHOULD return focus to the element that opened it: the element that had focus when #1 applied, kept across #13 and #14. It SHOULD do so when the container reaches `closed` (#12), unless focus has meanwhile moved to another element outside the container.

#### Focus on Restart

A restart (#14) happens while the user may be working elsewhere, for example in the list beside a non-blocking panel.

- A restart MUST NOT move focus that is outside the container, including to an element marked `autofocus` in re-created content.
- If a restart removes the focused element from the container, a positioned container MUST move focus as on opening, and an inline container SHOULD apply the same rule. This includes focus that the container element holds because edits are prevented during a submission (§8, Editing During Submission).
- The element that opened the container is unchanged, so focus still returns there on closing.

## 9. Performance Behavior

### Lazy Loading

In this section, *content* is everything the consumer's slots render. When `lazy=true`, implementations SHOULD defer rendering content until the container first enters `idle` (§8). This improves initial render performance for forms with expensive content. When `lazy=false`, implementations MAY render content before the first opening. Implementations MAY unmount content on entering `closed`. Whether or not they do, §8, Values Between Openings, governs which values carry into the next opening.

### Debounced Notifications

The `debounceMs` property controls the debounce duration for `onDirtyChange` notifications, as defined in §8, Dirty Tracking. It prevents excessive callbacks during rapid user input. It does not delay `isDirty`.

---

## 10. Implementation Requirements

### Positioning Behavior

Implementations MUST map each position to appropriate container behavior:

- **`center`**: Modal-style behavior with focus management and backdrop interaction
- **`left|right`**: Sidebar-style behavior with side-anchored positioning
- **`top|bottom`**: Drawer-style behavior with edge-anchored positioning
- **`inline`**: Embedded behavior within document flow

### Modality of Edge-Anchored Containers

The edge-anchored positions (`left`, `right`, `top`, `bottom`) MAY be rendered either as an overlay or as a non-blocking panel. The rendering mode determines the required semantics:

| Rendering mode | Description | Required semantics |
| --- | --- | --- |
| **Overlay** | Covers page content, usually with a backdrop. The page behind it does not accept interaction. | Modal dialog: exposed with a dialog role and as modal, focus trapped within the container, content behind it made inert, Escape closes. |
| **Non-blocking** | Pushes or sits beside page content. The page remains interactive. | Non-modal dialog: exposed with the `dialog` role and not as modal, no focus trap, Escape closes while focus is inside the container. |

An implementation MUST NOT combine the two, for example by blocking interaction with the page without exposing the container as modal. The `center` position is always modal.

Focus is *trapped* when Tab and Shift+Tab wrap within the container. A native `<dialog>` opened with `showModal()` does not do this by itself, because sequential navigation can leave the document. Which Escape key presses close a container is defined in §8, Escape Key.

### Dialog Semantics

- The required semantics MAY be provided implicitly by a native element or explicitly with ARIA attributes. For example, a `<dialog>` element has the `dialog` role, and one opened with `showModal()` is modal; another element needs `role="dialog"` and, when modal, `aria-modal="true"`.
- The dialog role is `dialog`. A modal container that presents an urgent message requiring a response, such as a confirmation, MAY use `alertdialog` instead.

### Accessibility

- Positioned containers (`center`, `left`, `right`, `top`, `bottom`) MUST implement the dialog semantics defined for their rendering mode
- Inline containers SHOULD follow standard form accessibility practices

### Form Integration

- All containers MUST render exactly one `<form>` element, structured as defined in §8.1
- State (`isDirty`, `isSubmitting`, `submitResult`) MUST be exposed as defined in §7
- The state machine in §8 MUST apply identically to all position types

## 10.1. Implementation Guidelines

### Position Interpretation Rules

Implementations MUST map positions to appropriate patterns but MAY adapt the specific presentation:

| Position | Required Pattern | Implementation Freedom |
|----------|-----------------|----------------------|
| `center` | Modal-style focus management, backdrop behavior | Visual design, animation style, exact centering method |
| `left/right` | Sidebar-style anchoring; semantics matching the rendering mode (see Modality of Edge-Anchored Containers) | Overlay vs push-content, slide direction, width |
| `top/bottom` | Drawer-style edge anchoring, dismissible behavior; semantics matching the rendering mode | Overlay vs non-blocking, slide animation, height, backdrop treatment |
| `inline` | Embedded in content flow, no focus trap | Visual boundaries, responsive behavior |

### Position Changes

The effective position (§5) can change while the container is open, because the viewport crosses the mobile breakpoint or because the consumer changes `position` or `mobilePosition`. Implementations MUST:
- Transition when the viewport crosses the mobile breakpoint defined in §5, if the effective mobile position differs from `position`
- Apply every change of the effective position while open, including between `inline` and a positioned value
- Preserve form values, `isDirty`, `isSubmitting`, `submitResult`, the dirty baseline, and a running inactivity timer (§8, Dirty Inactivity) across the change
- Not treat events that the change itself causes, such as a `change` event from a field that loses focus when it is moved, as value changes
- Not treat a position change as a state transition (§8): no lifecycle callback fires, and no close request is generated
- Keep focus within the container if it was there before the change

### Framework Integration Patterns

Implementations SHOULD follow their framework's conventions while maintaining contract compatibility:

- **React**: Hook-based state management, ref patterns
- **Vue**: Composable-based state, reactive properties
- **Svelte**: Runes-based state, reactive declarations
- **Angular**: Signal-based state; the content MAY use Angular's forms directives, and the container is not required to read values from a forms library (§6)
- **Custom elements**: Properties, methods, and events ([Appendix K](appendices/K-custom-elements.md))

---

## 11. Slots

| Slot            | Required: Yes/No | Description                                                                                              |
| --------------- | ---------------- | -------------------------------------------------------------------------------------------------------- |
| `header`        | No               | Container title and optional description; rendered in the header region                                  |
| `content`       | Yes              | Form fields and interactive content; rendered in the content region, inside the container's `<form>`     |
| `footer`        | No               | Primary and secondary action elements; rendered in the footer region                                     |
| `notifications` | No               | Inline status messages; rendered in the notifications live region                                        |

Regions and their placement are defined in §8.1. The footer slot's position relative to the `<form>` element is governed by `footerPlacement` (see §8.1, Footer Placement).

### Slot Data

Implementations MUST provide the following to slot content, in the way that is idiomatic for their framework (for example scoped slot props, render-prop arguments, or a context):

| Data | Provided to | Purpose |
| --- | --- | --- |
| `formId` | `footer` (MUST); other slots (MAY) | Associating submit buttons with the form (§8.1, Footer Placement) |
| `titleId` | `header` (MUST); other slots (MAY) | Labelling the container with the slot's title heading (§8.1, Header Region) |
| `isDirty`, `isSubmitting`, `submitResult` | All slots | Rendering state, such as disabling buttons while submitting or showing field errors from `submitResult` (§6, §7) |
| `resetDirtyBaseline` | All slots | Recapturing the dirty baseline after loading values (§7, Actions; §8, Dirty Tracking) |
| `requestClose` | All slots | Closing from a custom cancel or close control without bypassing close guards (§7, Actions; §8, Control Model) |
| `retry` | All slots | Submitting again from a custom retry control after a retryable error (§7, Actions) |
| `restart` | All slots | Discarding the edits and starting over, for example to load the same record again (§7, Actions; §8, #14) |
| `notifyValueChange` | All slots, when the implementation supports custom form values | Reporting a value change made through code (§6, Custom Form Values; §7, Actions) |

---

## 12. Versioning

- **Specification updates** follow semantic versioning principles
- **Breaking changes** require major version increment with migration documentation
- **Implementation compatibility** maintained within major version boundaries
- **Deprecation notices** provided minimum one minor version before removal

---

### Appendices

- [A: Position Reference](appendices/A-position-reference.md)
- [B: Implementation Examples](appendices/B-cross-framework-examples.md)
- [C: Migration Guide](appendices/C-migration-guide.md)
- [D: Common Patterns](appendices/D-common-patterns.md)
- [E: Testing Guidelines](appendices/E-testing-guidelines.md)
- [F: Mental Model](appendices/F-mental-model.md)
- [G: Slot Contracts](appendices/G-slot-contracts.md)
- [H: ARIA Mapping](appendices/H-aria-mapping.md)
- [I: Compliance Checklist](appendices/I-compliance-checklist.md)
- [J: State Flow Diagram](appendices/J-state-flow-diagram.md)
- [K: Implementing FCS as a Custom Element](appendices/K-custom-elements.md)