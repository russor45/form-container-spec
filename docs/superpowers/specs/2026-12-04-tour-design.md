# Design: The FormContainer Tour (`src/tour/`)

Status: approved in conversation, 2026-12-04. Implementation plan: [../plans/2026-12-04-tour.md](../plans/2026-12-04-tour.md).

## Context

The framework playgrounds (for example `src/reference-implementations/shadcn-vue/playground/App.vue`) show that every feature works. They serve as compliance benches for framework maintainers, but they don't teach. Each section names a prop and assumes the visitor already knows the spec.

The tour is a teaching experience that **lives with the spec**, not with any implementation, because the implementations may move out of this repo one day.

Its visitor hasn't picked a technology yet and wants to know two things:
- What does this give me?
- What problem does it solve?

The landing page (`/index.html`) already makes the case for the component with an imitation demo. The tour is the next step: a guided, problem-first walk through every feature, running on a **real** conforming implementation.

**Decisions:**
- **Name:** "tour", after *A Tour of Go*. Folder `src/tour/`.
- **Engine:** the Lit custom element `<fcs-form-container>` (`src/reference-implementations/lit`). It's framework-neutral and conforming.
- **Side-by-side "typical form vs FormContainer" demos:** only for the 4–5 problems people feel most. The other lessons are described in words, each with a live demo.
- **Look:** polished, not vanilla. It matches the landing page's visual language.
- **Hosting:** local only for now (`pnpm dev` / `pnpm build`). No CI or Pages, and no link from the landing page yet.
- **Code panels:** the spec's illustrative React-like syntax, as in Appendices B and D, with the relevant prop highlighted.

**Anti-goals:**
- Reading like a prop reference.
- Requiring framework knowledge to follow.
- A fake demo that can drift from the spec.
- Modifying any reference implementation.

## Approach

A single long page with problem-titled lessons, a sticky table of contents with scroll-spy, and deep-linkable anchors.

**Each lesson follows one template:**
1. **The problem:** a headline in the user's terms.
2. **Why it hurts:** 1–2 sentences.
3. **Try it:** numbered steps.
4. **The live demo:** either a side-by-side comparison or a single demo.
5. **What happened:** an explanation that appears after interaction.
6. **Live inspector:** state plus an event log.
7. **"How you turn it on":** a collapsed panel with illustrative code.
8. **Spec link:** the relevant spec section.

### Lessons

| # | Problem (heading) | Features taught | Demo |
|---|---|---|---|
| 1 | "Moving a form into a drawer means rebuilding it" | `position` ×6, `mobilePosition`/breakpoint, changing position while open keeps values and state, header slot | **Side by side.** The typical version remounts and loses typing. In FCS, a position switcher sits in a custom `header` slot, outside the inert page and outside the form. |
| 2 | "Did anything actually change?" | `isDirty`, revert-to-clean, `onDirtyChange` + `debounceMs`, values not leaking between openings, `resetDirtyBaseline` | Single demo |
| 3 | "They clicked Save twice" | `isSubmitting`, submits ignored while submitting, edits locked (`inert`), focus kept | **Side by side.** A "Records created" counter shows 2 for the typical form and 1 for FCS. |
| 4 | "The server said no, and nobody saw it" | `success`/`error`/`blocked`, field errors via `submitResult`, global messages in the live region, `retryable` and retry, raw exception text hidden | **Side by side.** The typical form logs to the console or shows the raw `TypeError` text. In FCS the error appears beside its field and there is a retry. |
| 5 | "They closed it and lost 10 minutes of work" | `preventCloseWhenDirty` + Discard (`open=false` bypass), `onCloseStart` confirm, close reasons, `dirtyInactivityMs` reminder | **Side by side.** In the typical form, Escape or a backdrop click destroys the typing. |
| 6 | "The record loads after the form opens" | `resetDirtyBaseline`, `formKey` record switching, `restart()`, `blocked` until loaded (the Appendix D pattern) | **Side by side.** The typical form shows "unsaved changes" right after loading, or saves blanks. |
| 7 | "One form, several actions" | `submitter` (Save draft vs Publish), data shape (checkbox and select-multiple arrays, files), native validation vs `nativeValidation=false` | Single demo |
| 8 | "It has to look like *our* app" | `header`/`footer`/`notifications` slots, `requestClose`, `footerPlacement="outsideForm"` with a sticky footer on long content, labels | Single demo |
| 9 | "Accessibility you didn't have to write" | Focus moves in, is trapped and returns to the opener; Escape is ignored inside an open popover or IME composition; live-region announcements; title labelling | Single demo with a native `popover` inside the content |
| 10 | Sandbox, then "Use it in your framework" | Every control at once (the playground controls ported to Lit), then links to `src/reference-implementations/*` and the spec | — |

The typical-form demos are labelled "A typical hand-rolled form". They use a plain `<dialog>` with the code most apps write. They are accessible apart from the one behavior they demonstrate, so axe still passes. They name no library.

## Architecture (`src/tour/`)

The project stands alone, like every other project in the repo. There is no root workspace.

- `package.json`: private, ESM, Node >=22.18. Depends on `"@form-container-spec/lit": "link:../reference-implementations/lit"`, `lit` 3.3.3, Tailwind v4 via `@tailwindcss/vite`, `shiki` (fine-grained bundle: tsx plus a light/dark theme pair). Dev: vite, typescript, vitest 4 browser mode with playwright, axe-core, ESLint 9. Scripts: `dev`, `build`, `preview`, `typecheck`, `lint`, `test`.
- `pnpm-workspace.yaml` with `packages: [.]`, as in `src/reference-implementations/angular/`. Also `.gitignore` and `README.md`.
- `vite.config.ts`: `base: './'`; `resolve.dedupe: ['lit']`, because the Lit package exports TS source and has its own `node_modules`.
- `index.html` and `src/main.ts`.
- `src/styles/`: `tokens.css` (the `:root` tokens from `/index.html`), `tour.css` (Tailwind `@theme` mapped to the tokens, plus prose and code styles), `fcs-theme.css` (styles the element through `[data-fcs-container]`, `[data-position]`, `[data-state]`, `[data-fcs-region]`, `[data-fcs-default-footer]`, `::backdrop`; per-position entry animations with `@starting-style`; exit transitions the element waits for through `getAnimations()`; a `prefers-reduced-motion` fallback).
- `src/components/`: light-DOM Lit elements `tour-shell`, `tour-lesson`, `tour-compare`, `tour-inspector`, `tour-code`, `tour-steps`.
- `src/lib/fake-server.ts`: simulated API with latency, a per-lesson outcome selector, a record store with a created-count, and a record loader keyed by id.
- `src/lib/observe.ts`: attaches to an `<fcs-form-container>`, wraps its `on*` callbacks to log events, and derives the lifecycle state (`closing`, `submitting`, `confirmingClose`, `idle`, `closed`), re-reading on `fcs-state-change`.
- `src/lessons/NN-<slug>.ts`: one module per lesson.
- `src/naive/`: the typical hand-rolled counterparts for lessons 1, 3, 4, 5 and 6.
- `tests/`: Vitest browser tests (Chromium).

**Limits of the Lit element to design around:**
- No default header close button; the `close-button` reason is shown through the custom header slot in lesson 1.
- Edge panels are always modal. Controls outside an open panel are inert, so demo controls live inside the slots, or are read before opening.
- The Retry label is hardcoded.
- Slots must be reassigned, or `requestUpdate()` called, when the tour's own state changes.
- Set `slots` and callbacks before `open`.
- Only Chromium is verified.

## Deferred

A landing-page link and CTA, a GitHub Pages workflow, and replacing the landing page's imitation demo with the real element.

## Verification

- `pnpm install --ignore-workspace && pnpm typecheck && pnpm lint && pnpm build` in `src/tour/`; the build works with `base: './'` and `pnpm preview`.
- `pnpm test` (Chromium): for each side-by-side lesson, a test reproduces the typical form's failure and asserts FCS doesn't have it (L1 values survive a position switch; L3 2 vs 1 records; L4 field error beside the field and no raw exception text; L5 Escape loses typical values, FCS rejects the close; L6 `isDirty` false after load and `formKey` switch clears values). Every lesson's demo opens and closes cleanly. axe-core reports no violations for the page and each open container.
- Manual pass with `pnpm dev`: light and dark, reduced motion, viewport below 768px, keyboard-only walk, screen-reader spot check.
