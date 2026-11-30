# Conformance

Statement of conformance to [Form Container Specification](../../../spec/specification.md) **v0.2.0** for the implementation class (§1.2). Requirements addressed to consumers are not listed.

## Automated requirements

Every MUST and SHOULD requirement marked **auto** is tested by the [conformance suite](../../conformance) in Chromium, through [`tests/conformance/adapter.tsx`](tests/conformance/adapter.tsx). [`COVERAGE.md`](../../conformance/COVERAGE.md) lists each requirement and its tests.

| Run | Command | Result |
| --- | --- | --- |
| MUST (blocking, part of `pnpm test`) | `pnpm test:conformance` | All applicable tests pass. |
| SHOULD (advisory) | `pnpm test:conformance:advisory` | All applicable tests pass. |

The edge positions are overlays, so the tests for non-blocking rendering are skipped. The suite runs the component under `StrictMode`.

## Manual requirements

`COVERAGE.md` marks these **manual**: the implementation attests to them. Test files are under `tests/`.

| ID | Requirement | Attestation |
| --- | --- | --- |
| `FCS-4-default-lazy` | `lazy` defaults to `false`, so content loads when the component mounts | **Deviation**, see below. |
| `FCS-5-mixed-warning` | Mixed positions warn during development | `component/attestation.test.tsx` — "§5 warns when %s is mixed with a mobilePosition of %s" |
| `FCS-6-library-same-source` | A form library source is also used for dirty tracking | Does not apply: no form library is integrated. Submit data and dirty tracking both read `new FormData(form)`. |
| `FCS-7-standard-patterns` | State is exposed through the framework's standard patterns | A `ref` handle, render-prop slots and a context hook: `component/api.test.tsx` — "shows live state straight after a synchronous input event", "passes state, ids and actions to every render prop and updates them", "gives nested components the live state and the actions" |
| `FCS-8-library-api-changes` | Changes through an implementation or form library API are observed | The component has no API that changes values, and no form library. Radix form controls, which change values without typing, are observed: `component/controlled.test.tsx` — "tracks a Radix checkbox, whose hidden input reports only a click" |
| `FCS-8-recapture-skipped` | A deferred capture is skipped once the container has moved on | `unit/machine.test.ts` — "skips the deferred capture and success call when %s first" |
| `FCS-8.1-non-landmark-elements` | Regions are rendered as non-landmark elements | `component/attestation.test.tsx` — "§8.1 renders the regions of a %s container as plain div elements" |
| `FCS-10-inline-practices` | Inline containers follow form accessibility practices | The inline `<form>` is named by its heading and described by its description, renders on the server, never traps or takes focus (apart from `autoFocus`): `unit/ssr.test.tsx` — "renders an open inline container, labelled, without browser globals"; `component/controlled.test.tsx` — "honours autoFocus in an inline container" |
| `FCS-10.1-framework-conventions` | The implementation follows framework conventions | Controlled `open` with `onOpenChange`, `ref` as a prop, render props, a context hook, `useSyncExternalStore`, server rendering and StrictMode safety: `component/strict.test.tsx` — "%s runs open → dirty → submit → success close → reopen once each", "leaks no id claims across mounts"; `component/ids.test.tsx` |

## Deviations

| Topic | Behavior | Reason |
| --- | --- | --- |
| `lazy=false` (§4, Default Values) | Content is rendered only while the container is open or closing, whatever `lazy` is. `lazy=true` therefore behaves as §9 recommends, and `lazy=false` does not render content at mount. | Mounting modal dialog content while closed would hide the rest of the page from assistive technologies. An inline container with `open=false` is removed from the document (§8). |
| Restoring focus after a submission (§8, Editing During Submission) | Focus is restored only if it is still on the container or the document body. | If the user has moved focus elsewhere meanwhile, taking it back would be disruptive. |

## Interpretations

- **When rendered slot data changes.** After a value changes, the `ref` handle shows the new `isDirty` at once. Render props and `useFormContainerContext()` receive it in the next task, because a render during the event would overwrite the user's edit in a controlled field.
- **When the content has rendered.** The dirty baseline is captured, and focus moved, one task after the content appears, so that controls that fill in over several renders (such as a Radix `Select`) are included.
- **Hidden trees.** While React hides a mounted container (`<Activity>`, Suspense), answers from `onSubmit` and `onCloseStart` wait, and apply when it is shown again.
- **Toggling `open` within one batch** is not observed: React applies only the final value.
- **`onDirtyChange` across openings.** The baseline capture at opening counts as a recapture (§8, Dirty Tracking). A consumer that closed a dirty container receives `false` when it next opens.
- **Dirty tracking before the first capture.** `isDirty` is `false` until the content of the opening has rendered. Content that renders later, such as a lazily loaded component, needs `resetDirtyBaseline()`.
- **Unknown `onSubmit` results.** A value that is neither `undefined` nor a `SubmitResult` is treated as success, with a development warning.
- **Changing `position` between `inline` and a positioned value while open** remounts the form and loses its DOM-held values. This is a change by the consumer, not a breakpoint transition, and is warned about in development. Breakpoint transitions never cross that boundary (§5).

## Not implemented (optional)

- Non-blocking rendering of edge-anchored positions (§10, MAY). They are overlays.
- Form-library integration (§6, MAY).
- A choice of initial focus target other than `autoFocus` (§8.1, MAY).
