# Conformance report: FCS v0.9.0, Angular

Run on 2026-12-07 with Angular 22.3.0, Vitest 4.1.12 and Playwright Chromium on Windows 11. **Only Chromium was
tested.**

## Results

| Run | Command | Passed | Failed | Skipped (of the level run) |
| --- | --- | --- | --- | --- |
| MUST (blocking) | `pnpm test:conformance` | 396 | 0 | 26 |
| SHOULD (advisory) | `pnpm test:conformance:advisory` | 36 | 0 | 1 |

Vitest also lists the tests of the level that was not selected as skipped, so the runs report 63 and 423 skipped.
The MUST run had one failure in an inactivity-timer test on its first attempt and passed in full when run again.

### Skipped tests

Four are `FCS-10-non-blocking` (`left`, `right`, `top`, `bottom`). **They do not apply:** every edge position is
rendered as an overlay, which §10 permits. Their overlay counterparts, `FCS-10-overlay-modal`, pass.

The other 23 (22 MUST, 1 SHOULD) test custom form values (§6, MAY), which this implementation does not support.

### Failing tests

None.

## Not implemented (optional)

- Custom form values (§6, MAY): not supported.

## Capability values

| Capability | Value |
| --- | --- |
| `defaultLabels` | `{ submit: 'Save', cancel: 'Cancel' }` |
| `renderingMode` | `overlay` for `left`, `right`, `top`, `bottom` |
| `outsideInteractionCloses` | `true` (primary press and release on the backdrop) |
| `mobileBreakpoint` | `768` |
| `retryLabel` | `'Try again'` |
| `locateRegion` | the element with class `fcs-<region>` |

## Manual requirements (`COVERAGE.md`)

### MUST

| Requirement | Met? | How |
| --- | --- | --- |
| `FCS-4-default-lazy` | Yes | `lazy` defaults to off. It permits early rendering, which this implementation does not do for either value (D-16). |
| `FCS-7-standard-patterns` | Yes | Read-only signals and methods on the component, reached by template reference, `viewChild` or injection; template context in slots. |
| `FCS-8-library-api-changes` | Not applicable | The implementation has no API that changes values. A reactive-forms `setValue` dispatches no event, so the consumer calls `resetDirtyBaseline()` or dispatches `input` (tested in `angular-api.spec.ts`). |
| `FCS-8-recapture-skipped` | Yes | The deferred capture is dropped if the opening, the submission count or the state has changed. Tested: *skips a deferred success capture, and its close, once the container has moved on*. |

### SHOULD

| Requirement | Followed? | How |
| --- | --- | --- |
| `FCS-5-mixed-warning` | Yes | `console.warn` in development mode. Tested: *warns in development about mixing inline and positioned values*. |
| `FCS-6-values-document-support` | Yes | Custom form values (§6, MAY): not supported. Submit data and dirty tracking both use `new FormData(form)`. |
| `FCS-7-react-to-changes` | Yes | Signals work with `computed`, `effect` and templates; `dirtyChange` is also an output. Tested: *lets the consumer template react to the state signals*. |
| `FCS-8-capture-before-input` | Yes | Captures run in microtasks, which finish before further user input. By construction; no test can place input between them. |
| `FCS-8.1-non-landmark-elements` | Yes | Every region is a `div`. Tested: *renders the regions as non-landmark elements*. |
| `FCS-10-inline-practices` | Yes | A native `<form>` named by its heading (a `form` landmark), in document flow, no focus trap, native controls and buttons, a polite live region, no Escape handling. Not checked with a screen reader. |
| `FCS-10.1-framework-conventions` | **Partly** | Signal inputs and state, outputs, standalone declarations, typed template slots, provider-based configuration. **Deviation:** no reactive-forms integration as a value source (below). |

## Deviations from SHOULD requirements (§1.2)

1. **§10.1, "reactive forms integration".** The container does not take values from a `FormGroup` or signal form.
   Reactive and template-driven forms work inside the content slot, and what the user types is tracked, but a value
   set from script needs `resetDirtyBaseline()` or an `input` event. Reason: §6 makes custom form values
   optional, and a second value source would change submit data and dirty tracking (NG-16, D-17).

No other deviation from a SHOULD requirement addressed to implementations is known.

## Limits of this report

- **Browsers:** where a browser lacks `closedby`, a platform close is cancelled or undone by reopening the dialog;
  where it lacks `moveBefore`, the form is moved with `appendChild` and focus restored. The second path of each has
  not been run in a browser that needs it. The reopen path is tested by calling `dialog.close()`.
- **Assistive technology:** not tested with a screen reader. The automated checks are the suite's axe-core rules.
- **Server-side rendering and zone.js applications:** not tested.
