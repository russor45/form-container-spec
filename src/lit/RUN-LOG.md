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
