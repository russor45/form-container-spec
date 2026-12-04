# A Tour of FormContainer

A guided, problem-first walk through every feature of the [Form Container Specification](../../spec/specification.md), running on a real conforming implementation.

Each lesson starts with a problem you have probably shipped ("They clicked Save twice", "The record loads after the form opens"), lets you reproduce it in a typical hand-rolled form, and then shows the same thing in a live FormContainer. A live inspector shows the state and every callback, and a collapsed panel shows how you turn the feature on.

## It lives with the spec

The tour teaches the specification, not a library. It runs on the Lit custom element `<fcs-form-container>` from [`../reference-implementations/lit`](../reference-implementations/lit), because that element is framework-neutral and conforming. The code panels use the spec's illustrative React-like syntax (Appendices B and D), never Lit syntax. The tour only uses the element's public API and styles it only through its public `data-fcs-*` hooks, so it never changes the implementation.

## Run it

This folder is its own pnpm root (`pnpm-workspace.yaml` with `packages: [.]`). Node 22.18 or later.

```bash
cd src/tour
pnpm install --ignore-workspace
pnpm exec playwright install chromium   # once, for the tests
pnpm dev
```

| Script | What it does |
| --- | --- |
| `pnpm dev` | Starts the Vite dev server. |
| `pnpm build` | Type-checks, then builds a static site into `dist/` with relative URLs (`base: './'`). |
| `pnpm preview` | Serves the built site. |
| `pnpm typecheck` | Runs `tsc --noEmit`. |
| `pnpm lint` | Runs ESLint. |
| `pnpm test` | Runs the Vitest browser tests in headless Chromium. |

Only Chromium is verified, both for the tests and for the tour itself.

## How it is built

- `src/components/`: light-DOM Lit elements: `tour-shell` (top bar, table of contents with scroll-spy, closing section), `tour-lesson` (the shared lesson template), `tour-compare`, `tour-inspector`, `tour-steps` and `tour-code` (Shiki).
- `src/lessons/NN-<slug>.ts`: one module per lesson, exporting a `Lesson` (see `src/lib/lesson.ts`).
- `src/naive/`: the "typical hand-rolled form" counterparts: plain `<dialog>` code, accessible apart from the one behaviour the lesson demonstrates.
- `src/lib/`: the fake server (latency, outcomes, records), the observer that logs callbacks and derives the lifecycle state, and `FcsDemo`, the base element for a lesson's FormContainer demo.
- `src/styles/`: the landing page's design tokens, the Tailwind v4 theme, and `fcs-theme.css`, which themes the element.
- `tests/`: one test file per lesson, plus page-wide checks (duplicate ids, axe, every demo opens and closes cleanly).

## Add a lesson

1. Write a failing test in `tests/lessons/lNN-<slug>.test.ts`, using `mountLesson`, `openDemo` and `fcsIn` from `tests/helpers.ts`.
2. Create `src/lessons/NN-<slug>.ts`. Extend `FcsDemo` for the demo: return slots and callbacks from `setup()` (they are set before the element ever opens), and apply choices made outside the demo in `beforeOpen()`. Call `refresh()` when your own state changes what a slot renders.
3. For a side-by-side lesson, add a `TypicalDialog` subclass in `src/naive/` and render both with `<tour-compare>`. Label nothing with a library name.
4. Fill in the lesson: the problem as `title`, `why`, `steps` (with `done` predicates over the event log), `whatHappened`, the illustrative `code` with highlighted lines, and the `spec` link.
5. Add it to `src/lessons/index.ts`. Prefix every element `id` with something unique: all lessons share one page.
