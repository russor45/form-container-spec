# Conformance

Statement of conformance to [Form Container Specification](../../../spec/specification.md) **v0.9.0** for the implementation class (§1.2). Requirements addressed to consumers are not listed.

## Automated requirements

Every MUST and SHOULD requirement marked **auto** is tested by the [conformance suite](../../conformance) in Chromium, through [`tests/conformance/adapter.tsx`](tests/conformance/adapter.tsx). [`COVERAGE.md`](../../conformance/COVERAGE.md) lists each requirement and its tests.

| Run | Command | Result |
| --- | --- | --- |
| MUST (blocking, part of `pnpm test`) | `pnpm test:conformance` | 396 passed, 63 skipped (37 SHOULD-level, 4 non-blocking, 22 for custom form values). |
| SHOULD (advisory) | `pnpm test:conformance:advisory` | 36 passed; the rest not selected or not applicable. |

The edge positions are overlays, so the tests for non-blocking rendering are skipped. Custom form values (§6, MAY) are not supported, so their tests are skipped. The suite runs the component under `StrictMode`.

## Manual requirements

`COVERAGE.md` marks these **manual**: the implementation attests to them. Test files are under `tests/`.

| ID | Requirement | Attestation |
| --- | --- | --- |
| `FCS-4-default-lazy` | `lazy` defaults to `false`, which permits rendering content before the first opening | `lazy` is optional and off by default. Content is rendered only while the container is open or closing, which §9 permits for either value. |
| `FCS-5-mixed-warning` | Mixed positions warn during development | `component/attestation.test.tsx` — "§5 warns when %s is mixed with a mobilePosition of %s" |
| `FCS-6-values-document-support` | Say so if custom form values are not supported | Custom form values (§6, MAY): not supported. Submit data and dirty tracking both read `new FormData(form)`. |
| `FCS-7-standard-patterns` | State is exposed through the framework's standard patterns | A `ref` handle, render-prop slots and a context hook: `component/api.test.tsx` — "shows live state straight after a synchronous input event", "passes state, ids and actions to every render prop and updates them", "gives nested components the live state and the actions" |
| `FCS-7-react-to-changes` | The consumer can react to state changes | Render props and the context hook re-render on every change, and `onDirtyChange` reports `isDirty`. The `ref` handle is for reading and has no events. |
| `FCS-8-capture-before-input` | A deferred capture runs before further user input | The capture runs in the effect that follows the next commit; it waits for no timer or frame. |
| `FCS-8-library-api-changes` | Changes through the implementation's API are observed | The component has no API that changes values. Radix form controls, which change values without typing, are observed: `component/controlled.test.tsx` — "tracks a Radix checkbox, whose hidden input reports only a click" |
| `FCS-8-recapture-skipped` | A deferred capture is skipped once the container has moved on | `unit/machine.test.ts` — "skips the deferred capture and success call when %s first" |
| `FCS-8.1-non-landmark-elements` | Regions are rendered as non-landmark elements | `component/attestation.test.tsx` — "§8.1 renders the regions of a %s container as plain div elements" |
| `FCS-10-inline-practices` | Inline containers follow form accessibility practices | The inline `<form>` is named by its heading and described by its description, renders on the server, never traps or takes focus (apart from `autoFocus`): `unit/ssr.test.tsx` — "renders an open inline container, labelled, without browser globals"; `component/controlled.test.tsx` — "honours autoFocus in an inline container" |
| `FCS-10.1-framework-conventions` | The implementation follows framework conventions | Controlled `open` with `onOpenChange`, `ref` as a prop, render props, a context hook, `useSyncExternalStore`, server rendering and StrictMode safety: `component/strict.test.tsx` — "%s runs open → dirty → submit → success close → reopen once each", "leaks no id claims across mounts"; `component/ids.test.tsx` |

## Deviations

| Topic | Behavior | Reason |
| --- | --- | --- |
| Restoring focus after a submission (§8, Editing During Submission) | Focus is restored only if it is still on the container or the document body. | If the user has moved focus elsewhere meanwhile, taking it back would be disruptive. |

## Interpretations

- **When rendered slot data changes.** After a value changes, the `ref` handle shows the new `isDirty` at once. Render props and `useFormContainerContext()` receive it in the next task, because a render during the event would overwrite the user's edit in a controlled field.
- **When the content has rendered.** The dirty baseline is captured, and focus moved, one task after the content appears, so that controls that fill in over several renders (such as a Radix `Select`) are included.
- **Hidden trees.** While React hides a mounted container (`<Activity>`, Suspense), answers from `onSubmit` and `onCloseStart` wait, and apply when it is shown again. Hiding also stops a running inactivity timer; the next value change starts it again.
- **Toggling `open` within one batch** is not observed: React applies only the final value.
- **Escape and popovers.** Radix cancels an Escape `keydown` while the container is the topmost layer, so a native `[popover]` inside a positioned container cannot close itself with Escape. The press is not a close request.
- **Escape after focus is lost.** A press on the page itself, with nothing focused, is a close request of the topmost dialog.
- **Dialog primitives in slot content.** The regions are rendered once, outside the dialog's component tree, so that a position change keeps the form. Radix dialog primitives such as `Dialog.Close` cannot be used in slot content; close with `requestClose`.
- **Server rendering.** The server's markup holds the form directly. After hydration it mounts once more into the movable surface, so a value typed before hydration is lost.
- **`onDirtyChange` across openings.** The baseline capture at opening counts as a recapture (§8, Dirty Tracking). A consumer that closed a dirty container receives `false` when it next opens.
- **Dirty tracking before the first capture.** `isDirty` is `false` until the content of the opening has rendered. Content that renders later, such as a lazily loaded component, needs `resetDirtyBaseline()`.

## Not implemented (optional)

- Non-blocking rendering of edge-anchored positions (§10, MAY). They are overlays.
- Custom form values (§6, MAY): not supported.
- A choice of initial focus target other than `autoFocus` (§8.1, MAY).
