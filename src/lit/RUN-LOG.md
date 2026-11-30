# Conformance run log

Commands are run in `src/lit/`. Environment: Windows 11, Node 26.0.0, pnpm 10.32.1, Vitest 4.1.12,
Playwright 1.65.1 (Chromium), viewport 1280×800.

## Run 0: baseline against a stub element (phase 3)

- **Date:** 2026-11-29
- **Command:** `pnpm test:conformance` (MUST)
- **Counts:** 319 tests: 0 passed, 288 failed, 31 skipped. Duration 909 s.
- **Failing:** every applicable MUST test, as expected: the stub renders nothing, so each fails with
  "No `<form>` holds the content slot" or a timeout waiting for rendered output. Individual IDs are
  not listed for this run.
- **Purpose:** confirms that the suite loads, mounts through the adapter and runs.

## Run 1: first full run, feature-complete (phase 5)

- **Date:** 2026-11-29
- **Code:** commit "feat(lit): the fcs-form-container element" and its parents.
- **MUST** (`pnpm test:conformance`): 319 tests: **288 passed, 0 failed, 31 skipped**. Duration 63 s.
- **SHOULD** (`pnpm test:conformance:advisory`): 319 tests: **27 passed, 0 failed, 292 skipped**.
- **Skips, MUST run:** 27 SHOULD-level tests (level not selected) and the 4
  `FCS-10-non-blocking` tests (left, right, top, bottom), because the adapter reports every edge
  position as an overlay.
- **Skips, SHOULD run:** the 288 MUST-level tests above and the same 4 non-blocking tests.
- **Failing requirement IDs:** none.
- **Failures caused by misreading the specification:** none.
- **Console output:** Lit's development-mode notice, and the expected warning for the suite's
  invalid position.

### How much to read into a clean first run

- Nothing was changed in response to the suite before this run. The suite's test sources had not
  been read. The one exception: the Run 0 output quoted a few lines of `src/context.ts` in a stack
  trace (how the suite finds the form).
- The adapter was written from `adapter.ts`, `nodes.ts` and the README.
- Own tests (104 unit and component tests) passed before this run. The state machine was written
  test-first, watching each file fail. The element and its DOM helpers were written in one pass
  after their tests were seen failing against the stub, not step by step as phase 4 suggests, so the
  history has fewer implementation commits than the brief's list.
- A pass shows the suite found no violation. It does not confirm the readings recorded in
  `AMBIGUITY-LOG.md`; where the suite accepts more than one reading, the log notes it (see the
  `suite` entries, added after this run).
