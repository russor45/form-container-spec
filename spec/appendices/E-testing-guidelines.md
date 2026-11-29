## Appendix E: Testing Guidelines

This appendix is informative.

### Conformance Suite

[`src/conformance`](../../src/conformance) tests an implementation in a real browser, against the DOM it renders. It is framework-agnostic. Each test is named after the requirement it checks.

To run it against an implementation:

1. Add the package `@form-container-protocol/conformance` to the implementation's development dependencies.
2. Write an adapter that mounts the container, applies prop changes, and exposes the state and actions of §7.
3. Call `runConformance(...)` from a Vitest browser-mode test file, once with `levels: ['MUST']` and, separately, with `levels: ['SHOULD']`.

The [suite's README](../../src/conformance/README.md) describes the adapter contract and the configuration. The shadcn-vue reference implementation is wired up as an example:

```sh
cd src/reference-implementations/shadcn-vue
pnpm test:conformance            # MUST requirements
pnpm test:conformance:advisory   # SHOULD requirements
```

### What Passing Means

An implementation conforms if it satisfies every MUST and MUST NOT requirement addressed to implementations in §3–§11 (§1.2). The suite covers part of that:

- Every automated MUST test passes. A skipped test is acceptable only where it does not apply, for example the non-blocking tests of an implementation whose edge positions are all overlays. A test skipped because the adapter omits an optional capability leaves that requirement to be checked by hand.
- Requirements marked **manual** cannot be checked automatically. The implementation attests to them itself.
- Requirements marked **consumer** apply to application code and are not tested.
- A SHOULD requirement that is not followed SHOULD be documented, with the reason (§1.2).

[`COVERAGE.md`](../../src/conformance/COVERAGE.md) lists every requirement with its check type and tests.

### Testing Applications

The suite does not test consumers. Application tests should cover the consumer requirements, in particular:

- a guarded container (`preventCloseWhenDirty`) offers a keyboard-operable way to discard and close (§8);
- every `onSubmit` promise settles (§8);
- a custom `notifications` slot presents every message as text (§6).

---
