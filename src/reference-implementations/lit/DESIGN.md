# Design: `<fcs-form-container>`

A Lit 3 custom element implementing the Form Container Specification (FCS) v0.3.0. This document was
written before the component code. Log entry numbers (`A-nn`) refer to `AMBIGUITY-LOG.md`.

## 1. Decisions the specification leaves open

### 1.1 Shadow DOM or light DOM

| Option | Assessment |
| --- | --- |
| Shadow root with native `<slot>`s | Slotted controls are not descendants of the shadow `<form>`, so they are missing from its `FormData` and its events. Slots carry no data, and an empty slot looks like an absent one (A-04). |
| Shadow root, consumer content rendered by render functions inside it | Works for the form, but consumer CSS no longer reaches consumer content, and ids, `form=` and `getElementById` stop at the shadow boundary (A-05). |
| Mixed: `<form>` in light DOM, chrome in shadow | Two trees to keep consistent; `aria-labelledby` would cross them. |
| **Light DOM, render functions** | One tree. Controls are real descendants of the `<form>`; ids resolve; consumer CSS applies. |

**Chosen: light DOM** (`createRenderRoot()` returns the element). Consumer content is whatever the
slot render functions return (any Lit renderable, including DOM nodes), rendered *inside* the
container's templates, so it is a descendant of the one `<form>`. Costs: no style encapsulation
(styles are namespaced under `data-fcs-*` and adopted into the element's root node), and existing
children of the element are not used.

### 1.2 Callbacks

- **Function properties** `onSubmit`, `onCloseStart`, `onOpenChange`, `onDirtyChange`,
  `onDirtyInactivity`, `onCloseComplete`, with the signatures of spec §4. They are properties only.
- Alternative considered: events carrying `respondWith(promise)` for the two that return values. It
  makes "no handler" and "handler returned `undefined`" hard to tell apart, which matters for
  `onCloseStart` (#4 against #5).
- Notification-only callbacks are *additionally* dispatched as non-bubbling events
  (`fcs-open-change`, `fcs-dirty-change`, `fcs-close-complete`), after the callback.
- `onDirtyInactivity` has no event, because its presence is what turns dirty inactivity on (spec §8) and an element cannot tell whether an event has listeners.
- An exception thrown by a notification callback is reported with `reportError` and does not
  interrupt the state machine.

### 1.3 Slot data

- **Chosen:** `element.slots = { content, header?, footer?, notifications? }`; each is
  `(data: SlotData) => unknown` (a Lit renderable). All slots receive all of `formId`, `titleId`,
  `isDirty`, `isSubmitting`, `submitResult`, `resetDirtyBaseline`, `requestClose`, `retry`, `restart`.
- The container re-runs them on every update, so state changes reach the content through Lit's
  diffing, which keeps DOM nodes (and what the user typed) in place.
- When the consumer's own state changes, the consumer assigns a new `slots` object or calls
  `requestUpdate()`.
- Alternatives: native slots plus `@lit/context` (does not solve membership of the form, A-04);
  events publishing the data (consumer must render elsewhere).
- "Absent" means the property in `slots` is `undefined`. A function returning `nothing` is a
  provided slot that renders nothing.

### 1.4 Dialog primitive

- **Chosen:** native `<dialog>` with `showModal()` for all five positioned values (all overlays).
  Modality and the inert background come from the platform.
- `closedby="none"` and `preventDefault()` on Escape `keydown`; the container decides itself.
  The `cancel` event is also cancelled, and a dialog closed behind the machine's back is reshown (A-29).
- Focus containment: native modality plus a Tab wrap-around at both ends (A-32).
- Outside interaction: press and release on the backdrop requests `outside`.
- Alternatives: `popover` (not modal), a `div` with `inert` on siblings (re-implements the platform).
- Non-blocking edge panels are **not** implemented.
- `inline` renders a `div` wrapper; the `<form>` carries `aria-labelledby`.
- The header and form live in one persistent "surface" node that Lit renders into separately and
  that is *moved* between the dialog and the inline wrapper, so a change of position never
  re-creates controls (A-22).

### 1.5 State and actions for the consumer

- Read-only properties `isDirty`, `isSubmitting`, `submitResult` (also `formId`, `titleId`,
  `effectivePosition`).
- Methods `resetDirtyBaseline()`, `requestClose(reason)`, `retry()` and `restart()`.
- Event `fcs-state-change` when any of the three states changes (A-26).
- Alternative: a reactive controller. It would only help Lit consumers.

### 1.6 Controlling the component

- Every scalar input of §4 is both a property and an attribute; functions and `slots` are
  properties only. `closeOnSuccess` uses `close-on-success="false"` (A-28). The title is
  `formTitle` / `form-title` (A-03).
- Nothing is reflected, and the element never writes `open`.
- The `open` setter drives the state machine **synchronously** once the element is connected
  (A-13). Rendering is batched by Lit; work that needs the DOM (showing the dialog, baseline
  capture, focus, edit lock) happens after the update. Other inputs are read when needed.
- `updateComplete` also waits for that post-render work.

## 2. Public API

**Element:** `<fcs-form-container>` (class `FcsFormContainer`).

| Property | Attribute | Default |
| --- | --- | --- |
| `position` | `position` | required (`center` if never valid, A-01) |
| `open` | `open` | `false` |
| `formTitle` | `form-title` | `"Form"` |
| `formKey` | `form-key` (a string) | — |
| `mobilePosition` | `mobile-position` | derived (§5) |
| `footerPlacement` | `footer-placement` | `insideForm` |
| `closeOnSuccess` | `close-on-success` | `true` |
| `preventCloseWhenDirty` | `prevent-close-when-dirty` | `false` |
| `lazy` | `lazy` | `false` |
| `debounceMs` | `debounce-ms` | `300` |
| `mobileBreakpoint` | `mobile-breakpoint` | `768` |
| `headingLevel` | `heading-level` | `2` |
| `submitLabel` | `submit-label` | `"Save"` |
| `cancelLabel` | `cancel-label` | `"Cancel"` |
| `onOpenChange`, `onSubmit`, `onCloseStart`, `onDirtyChange`, `onCloseComplete`, `slots` | — | — |

Read-only: `isDirty`, `isSubmitting`, `submitResult`, `formId`, `titleId`, `effectivePosition`.
Methods: `resetDirtyBaseline()`, `requestClose('cancel' | 'close-button')`, `retry()`, `restart()`.
Events: `fcs-state-change`, `fcs-open-change` (`detail: { open: false, reason }`),
`fcs-dirty-change` (`detail: { isDirty }`), `fcs-close-complete`.
Slots: render functions, §1.3.

## 3. State machine

`src/machine.ts` is framework-free TypeScript: class `ContainerMachine`, holding the §8 state and
talking to the outside only through a `MachineHost` interface (callbacks, form values, "after
render" scheduling, exit transition). Inputs: `setOpen`, `submit`, `requestClose`, `restart`,
`valuesChanged`, `resetDirtyBaseline`, `exitFinished`, `destroy`. Each method cites the transition
numbers it implements.

- State is updated **before** any callback runs, so re-entrant calls see the new state.
- Submissions and close confirmations each carry a sequence number (Submission Tracking; A-16).
- An *idle epoch*, incremented every time `idle` is left, implements the skipping of a deferred
  success capture.
- `onDirtyChange` debouncing is a separate small class (`DirtyNotifier`).

## 4. Test strategy

- **Unit** (Node): the state machine, transition by transition against the §8 table with a fake
  host and fake timers; position resolution; outcome interpretation.
- **Component** (Vitest browser mode, Chromium): form data and dirty comparison, structure,
  dialog semantics, focus, edit lock, responsive changes, slots.
- **Conformance**: the suite through `tests/conformance/adapter.ts`, with separate MUST and SHOULD
  projects.
- TypeScript `strict` type-check.
- Tests are written before the code they cover.

## 5. Dependencies

Runtime: `lit` only. Dev: `vite`, `vitest`, `@vitest/browser-playwright`, `playwright`,
`typescript`, `@types/node`. No focus-trap or UI libraries.
