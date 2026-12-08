# FCS conformance suite

Tests an implementation of the [Form Container Specification](../../spec/specification.md) (v0.9.0) in a real browser, against the DOM it renders. It works with any framework: you write a small adapter and one test file.

## What it checks

Each test is tied to one requirement in [`src/requirements.ts`](src/requirements.ts), and its name starts with the level and ID, for example `[MUST] FCS-8-reject-dirty`.

The suite reads only what the specification says an implementation exposes:

- the DOM
- the callbacks (`onOpenChange`, `onSubmit`, `onDirtyChange`, `onDirtyInactivity`, `onCloseStart`, `onCloseComplete`) and, for custom form values, `getValues` and `valuesEqual`
- the state and actions of §7
- the data passed to slots (§11)

It never reads an implementation's internal state names.

## Running it

Your package needs Vitest 4 in [browser mode](https://vitest.dev/guide/browser/). Add the suite as a dependency:

```json
"@form-container-spec/conformance": "link:../path/to/src/conformance"
```

Write one test file. The runner and browser tools are passed in, so that only one copy of Vitest is loaded; a second copy fails with "failed to find the runner".

```ts
import { runConformance } from '@form-container-spec/conformance'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { adapter } from './adapter.js'

runConformance({
  adapter,
  runner: { describe, it, expect, beforeEach, afterEach, vi },
  browser: { page, userEvent },
  levels: ['MUST'],
})
```

The suite ships TypeScript source, which your Vite transforms. A linked package resolves to a path outside your project, so allow Vite to serve it:

```ts
import { searchForWorkspaceRoot } from 'vite'

server: {
  fs: { allow: [searchForWorkspaceRoot(process.cwd()), '/absolute/path/to/src/conformance'] },
},
optimizeDeps: { include: ['@form-container-spec/conformance > axe-core'] },
```

Load your implementation's stylesheet from the adapter. Placement, visibility and button order are judged from the rendered layout.

The suite expects a viewport of 1280×800 and resizes it itself. It uses real timers and real pointer and keyboard input.

### MUST and advisory runs

- `levels: ['MUST']` is the blocking result.
- `levels: ['SHOULD']` is advisory. Run it from a separate test file or project so that it does not fail CI.

Tests for a level that is not selected show as skipped.

## Writing an adapter

An adapter implements the `Adapter` interface in [`src/adapter.ts`](src/adapter.ts). The [Vue adapter](../reference-implementations/shadcn-vue/tests/conformance/adapter.ts), the [React adapter](../reference-implementations/shadcn/tests/conformance/adapter.tsx) and the [Lit adapter](../reference-implementations/lit/tests/conformance/adapter.ts) are complete examples.

| Member | Contract |
| --- | --- |
| `mount({ host, props, slots })` | Render your container into `host` with the §4 props. Resolve once it has rendered. |
| `update(changes)` | Apply the prop changes synchronously, re-run the slot renderers as a consumer's re-render would, and resolve after the framework flushes. |
| `state()` | `isDirty`, `isSubmitting` and `submitResult` as the consumer sees them. Must stay readable while closed. |
| `actions` | `resetDirtyBaseline()`, `requestClose(reason)`, `retry()` and `restart()` as the consumer calls them, plus `notifyValueChange()` if you support custom form values. |
| `flush()` | Resolve once pending renders are applied. |
| `unmount()` | Remove the container. |

Pass the callbacks through unchanged. Do not add defaults for omitted props: several tests check your defaults.

### Slot content

Slots are functions from slot data to a framework-neutral node description:

```ts
type NodeSpec = string | {
  tag: string
  attrs?: Record<string, string | number | boolean>
  on?: Record<string, (event: Event) => void>
  children?: NodeSpec[]
}
```

**Render `attrs` as HTML attributes, never as DOM properties.** Attributes are the initial state: user edits then survive re-renders, and the values count as defaults for dirty tracking. `true` is an empty attribute and `false` omits it; the exported `domAttributes()` does that conversion.

| Spec | Vue (`h`) | React |
| --- | --- | --- |
| any attribute | prefix the key with `^`, for example `^value` | the same prop, or its React name |
| `value` | `^value` | set the attribute from a `ref`; with `defaultValue`, a re-render cannot change it |
| `checked` | `^checked` | `defaultChecked` |
| `<select>` with `selected` options | options keep `^selected` | `defaultValue` on the `<select>` |
| `<select multiple>` | plain `multiple`, so it is set before the options | `multiple` |
| `on.click` | `onClick` | `onClick` |

Slot data is passed to the renderer as your implementation provides it. Call the renderer during rendering so that it re-runs when the data changes.

### Capabilities

| Capability | Meaning |
| --- | --- |
| `defaultLabels` | Accessible names of the default footer buttons, used to find them. |
| `renderingMode(position)` | `overlay` or `non-blocking` for each edge position (§10). Decides which modality tests run. |
| `outsideInteractionCloses` | Whether outside interaction issues a close request (§8). |
| `mobileBreakpoint` | Default 768. |
| `retryLabel` | Accessible name of the retry control, if you present one. Without it the retry affordance tests are skipped. |
| `locateRegion(container, name)` | Finds a region element. Without it the "exactly two buttons" test is skipped. |
| `customFormValues` | `true` if you support custom form values (§6, MAY): `getValues`, `valuesEqual` and `notifyValueChange()`. Without it the `values` tests are skipped. |

## Coverage

[`COVERAGE.md`](COVERAGE.md) lists every MUST and SHOULD requirement of §3–§11 with its check type and tests:

- **auto**: tested by the suite.
- **manual**: cannot be checked automatically. An implementation attests to these itself.
- **consumer**: a requirement on application code. The suite's own content obeys these but does not test them.

Passing the suite therefore does not by itself establish conformance: the manual items remain.

## Limits

- The container must render in the document tree: the suite finds the form, the title and the notifications region with document queries, which do not cross a shadow root. A shadow root around the form or the regions is not supported.
- Layout checks assume a left-to-right page.
- "Inert background" is accepted from an `[inert]` ancestor or a modal `<dialog>`, and otherwise tested with a real click on the page behind.
- Timing tests allow generous upper bounds. "Immediately" is checked as well before `debounceMs` would have elapsed.
- Form library integrations are not exercised.

## Known reference deviations

None observed: the [shadcn-vue](../reference-implementations/shadcn-vue), [shadcn React](../reference-implementations/shadcn) and [Lit](../reference-implementations/lit) references each pass every automated MUST and SHOULD test that applies to them. shadcn-vue and Lit support custom form values (418 MUST tests; 37 and 36 SHOULD tests). shadcn React does not, so the `values` tests are skipped for it (396 MUST and 36 SHOULD tests). Their edge positions are overlays, so the 4 non-blocking tests are skipped. Lit's inline container does not hold focus during a submission, so one restart focus test does not apply to it.

## Developing the suite

```sh
pnpm install
pnpm typecheck
pnpm test             # Node self-tests
pnpm coverage:check   # every auto requirement has a test; regenerates COVERAGE.md
```

Needs Node 22.18 or later. Add a requirement to `src/requirements.ts`, then register its tests with `req(id, level, [detail,] fn)`, passing the ID and level as string literals.
