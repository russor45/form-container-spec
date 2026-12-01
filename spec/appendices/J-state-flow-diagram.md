## Appendix J: State Flow Diagram

*This appendix is informative. The normative state machine is defined in spec §8, and it governs where this appendix or the diagram differs.*

![Form Container Diagram](../../docs/form-container-state-flow.svg)

> **Note:** The diagram predates the §8 state machine. It does not show the `confirmingClose` and `closing` states or close guards, and it still refers to `resetOnClose`, which is not part of the specification.

### Key Transition Rules

- **Control model**
  - `open` is controlled by the consumer. The container requests closure with `onOpenChange(false, { reason })` and never opens itself.
  - Close guards apply only to close requests (Cancel, Escape, outside interaction, header close control, `requestClose`). When the consumer sets `open=false` directly, the container closes without consulting them.
  - The container mounts in `closed`. Mounting with `open=true` opens it immediately, exactly as setting `open` to `true` would.
  - Values the user entered, and held by the container or the DOM, do not carry into a later opening, including a reopening during `closing`.
- **Restart**
  - Changing `formKey`, or calling `restart()`, while open starts the container over: values, state, the baseline, and any current submission are discarded, without an exit transition or a callback for opening or closing.
  - It bypasses the close guards, and it never moves focus that is outside the container.
- **Dirty tracking**
  - The dirty baseline is captured on open and recaptured after a `success` result or a `resetDirtyBaseline()` call (for example after loading values into an open edit form).
  - `isDirty` updates immediately, except after a `reset` event, where it updates in a following task, once the values are restored. `onDirtyChange` is debounced by `debounceMs` and fires only when the value changes.
  - With `dirtyInactivityMs` and `onDirtyInactivity`, the container calls `onDirtyInactivity()` once the form has been dirty in `idle` with no value change for `dirtyInactivityMs`. Each value change restarts the timer. Becoming clean or leaving `idle` stops it.
- **Close guards** (evaluated in order)
  1. While `submitting` or `confirmingClose`, close requests are rejected.
  2. If `preventCloseWhenDirty=true` and `isDirty=true`, the request is rejected and `onCloseStart` is not called.
  3. If `onCloseStart` is provided, it is called with the reason. A result of `false`, a throw, or a rejection keeps the container open.
  4. Otherwise `onOpenChange(false, { reason })` is called.
- **Way out**
  - With `preventCloseWhenDirty=true`, the consumer provides a control that discards changes and closes.
  - The consumer ensures that `onSubmit` settles.
- **Submission lock**
  - While `isSubmitting=true`, further submits are ignored and close requests are rejected.
  - In `submitting`, the user cannot change the values being submitted.
  - The browser's native form submission is always cancelled, including for ignored submits.
- **Results**
  - `success` (or a `void` return) recaptures the baseline. With `closeOnSuccess=true`, it calls `onOpenChange(false, { reason: 'success' })` without evaluating guards.
  - `error` and `blocked` keep the container open, set `submitResult`, and leave `isDirty` unchanged. A thrown error or rejection is treated as `error`.
  - An implementation never resubmits on its own. For an `error` with `retryable: true`, a retry affordance or `retry()` submits the form again, like any other submission.
  - A result that arrives after the container has closed is discarded.
- **Close completion**
  - `onCloseComplete` fires once the exit transition finishes. For `inline`, that is immediately on removal.
