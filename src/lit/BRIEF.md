# Clean-room brief: a Lit implementation of the Form Container Specification

You are building an independent implementation of the Form Container Specification (FCS) v0.2.0 using Lit and TypeScript. This brief is self-contained: it gives you everything you need apart from the documents it tells you to read. Read the whole brief before starting.

## 1. Problem statement

Web applications show the same form in different containers: a modal dialog, a side sheet, a top or bottom drawer, or inline in the page. Each container component has its own API, and the behaviour around the form gets rebuilt for every form and is frequently wrong. That behaviour includes:
- refusing to close when there are unsaved changes,
- ignoring a submission that finishes after the container was reopened,
- locking fields while a submission is in flight,
- showing and announcing errors,
- moving and restoring focus,
- exposing the right accessibility semantics.

The FCS specifies that behaviour once, as a single component contract. One `position` value chooses the container, and the behaviour is identical in every position. It is written in terms of web platform features (`<form>`, `<dialog>`, `FormData`, DOM events, focus, WAI-ARIA), so it should be implementable in any web framework.

Your job is to test that claim. Build a conforming implementation **from the specification alone**, in a paradigm the specification has not been implemented in before: Web Components with Lit. You will be judged on three outputs, in this order of importance:

1. **The ambiguity log.** Record every place where the specification made you guess, contradicted itself, under-specified something, or was hard to apply to Web Components. This is the main research result.
2. **A conforming implementation** that passes the conformance suite's MUST run.
3. **Honest records:** what failed on the first run, what you changed, and what you interpreted.

An implementation that passes with a thin log is worth *less* than one with a careful log. Do not smooth over a guess. Write it down.

## 2. Mental model (orientation only; the specification governs)

This is a map to help you read the specification. Where it differs from `spec/specification.md`, the specification wins. Do not implement from this section.

- **Form first, container second.** There is exactly one `<form>`. `position` (`center`, `left`, `right`, `top`, `bottom`, `inline`) decides only where and how it is presented: a modal dialog, an edge-anchored dialog, or inline in the page flow. Lifecycle, submission and state behave identically in every position. `mobilePosition` swaps the position below a viewport breakpoint without disturbing state.
- **The consumer owns visibility.** `open` is controlled by the consumer. The container never opens or closes itself. It *requests* closing by calling `onOpenChange(false, { reason })`. Guards (`preventCloseWhenDirty`, `onCloseStart`) apply only to those requests. When the consumer sets `open=false` directly, the container closes unconditionally.
- **A state machine is the core.** §8 defines states (`closed`, `idle`, `submitting`, `confirmingClose`, `closing`) and a numbered transition table. Almost every other rule hangs off it. Treat the table as the source of truth.
- **The submission contract.**
  - `onSubmit(data)` receives the form's values and returns nothing, a `SubmitResult` (`success`, `error` or `blocked`), or a promise of either.
  - The container interprets the outcome, exposes `isSubmitting` and `submitResult`, and tracks which submission is current, so that stale results are ignored.
- **Dirty tracking.** A baseline of form values is captured when the container opens and compared *by value* with the current values, giving `isDirty`. It is recaptured on success and on `resetDirtyBaseline()`.
- **Structure and accessibility.**
  - The container holds a header region (with a title heading), then the `<form>`. The form holds the content region, a notifications live region, and the footer (unless the footer is placed outside the form).
  - Each region has a slot with a default. The implementation passes slot data (ids, state, actions) to slot content.
  - The positioned containers are dialogs with defined modality and focus behaviour.
- **Two conformance classes.** The *implementation* (what you build) and the *consumer* (the application using it). You must meet the implementation requirements. The suite's own test content plays the consumer.

## 3. Access rules: this is a clean room

Other implementations of this specification exist in this repository. You must not see them. Their absence is what makes your work valuable.

**You may read:**
- `spec/` (the specification and all appendices)
- `src/conformance/` (the conformance suite: README, `COVERAGE.md`, source and scripts)
- `docs/*.svg` and `docs/*.ascii.txt` (diagrams the appendices refer to)
- the root `README.md`, `LICENSE`, `SPEC-LICENSE.md`, `AGENTS.md`
- `src/lit/` (your own work)
- public documentation for Lit, TypeScript, Vitest, Playwright, MDN, the HTML standard, and WAI-ARIA and its Authoring Practices

**You must not read, list, search, open, or otherwise access:**
- `src/reference-implementations/` (anything inside it)
- `src/consumers/` (anything inside it)
- `docs/superpowers/`
- `project-documentation/`
- the git history or diffs of any of those paths (`git log -p`, `git show`, `git diff`, `git blame` and so on). Run plain `git log --oneline` or `git status` only for your own work.
- copies of this repository elsewhere, for example on GitHub
- other implementations of this specification found on the web. Do not search for "Form Container Specification" or "Form Container Protocol" implementations.

**How to stay clean in practice:**
- Scope every file search (glob, grep, `ls`, `find`) to an allowed directory. Never search from the repository root.
- Some allowed files link to forbidden ones. For example, the suite README links to two adapters, and Appendix E mentions a reference implementation folder. **Do not follow those links.** Treat them as dead.
- If you accidentally see the content of a forbidden file, stop reading it, and record in the ambiguity log what you saw and when. Don't hide it; it affects how the results are read.

**Do not modify** anything in `spec/` or `src/conformance/`. If you believe the suite or the specification is wrong, record it in the ambiguity log (category `suite` or `spec`) and work around it in your own code, or mark it as a known failure. Do not patch it.

## 4. Decisions you must make and record

The specification leaves these to the implementation. Decide each one and record it in `src/lit/DESIGN.md` before writing component code: the options you considered, what you chose, and why. Wherever the specification made the decision harder or unclear, add a log entry as well.

1. **Shadow DOM or light DOM.** Do you render into a shadow root, the light DOM, or a mix? How does the consumer's content end up inside the single `<form>`, so that it is part of that form's `FormData` and covered by its events?
2. **Callbacks whose return value matters.** How do consumers supply `onSubmit` and `onCloseStart`, whose return values the container needs? How are notification-only callbacks (`onOpenChange`, `onDirtyChange`, `onCloseComplete`) delivered?
3. **Slot data.** How do `formId`, `titleId`, state and actions (§11) reach consumer content in the header, content, notifications and footer slots, and how does that content update when they change?
4. **Dialog primitive.** What implements the positioned containers, and how do you achieve modality, focus containment, an inert background and Escape handling?
5. **State and actions for the consumer.** How do consumers read `isDirty`, `isSubmitting` and `submitResult` and call `resetDirtyBaseline()` and `requestClose()` (§7)?
6. **Controlling the component.** Is each §4 input an attribute, a property, or both? How do prop changes made in one turn batch into renders?

## 5. Constraints

- **Stack:** Lit 3 and TypeScript, with exact versions pinned in `package.json`. No UI component libraries: no Shoelace or Web Awesome, no Material Web, no Radix ports, no focus-trap packages. Use the web platform. A tiny dev-only dependency is fine if you justify it in `DESIGN.md`.
- **Styling:** plain CSS that meets the layout requirements (placement, button order). Visual design isn't judged.
- **Scope:**
  - Implement every MUST and SHOULD addressed to implementations, in §3–§11.
  - Form-library integration (§6, MAY) is out of scope.
  - Edge positions may be overlays. If you also implement non-blocking rendering for an edge position, report it through the adapter's `renderingMode`. That is a stretch goal.
- **Location:** everything you write goes in `src/lit/`.
- **Shell:** follow `AGENTS.md`. On Windows, run PowerShell commands one at a time.
- **Commits:** commit to the current branch at the end of each phase (§7), using conventional commit messages with a `lit` scope, for example `feat(lit): lifecycle state machine`. The history is part of the evidence. Don't squash it.

## 6. Toolchain facts

- Node 22.18 or later and pnpm 10 are installed. Playwright's Chromium is installed.
- **The conformance suite** is `src/conformance`. Its README describes the adapter contract, slot content, capabilities and the Vitest configuration it needs. Its `src/adapter.ts` defines the exact types.
  - Depend on it from `src/lit/package.json` with `"@form-container-protocol/conformance": "link:../conformance"`. The package scope still has the specification's old name; that is expected.
  - Run `pnpm install` in `src/conformance` first, if its `node_modules` is missing.
- **Vitest setup:**
  - The suite runs in Vitest 4 **browser mode** with Playwright Chromium, at a 1280×800 viewport, with real timers and real input.
  - Follow the README's notes on `server.fs.allow` and `optimizeDeps`.
  - Keep two runs: `levels: ['MUST']`, which is blocking, and `levels: ['SHOULD']`, which is advisory and kept as a separate project or file.
- **Slot content** arrives as framework-neutral `NodeSpec` objects. Render `attrs` as **attributes**, never as properties, as the suite README explains. Lit's default attribute bindings fit this. Event listeners come in `on`.
- **`COVERAGE.md`** lists every requirement ID (`FCS-…`) as `auto`, `manual` or `consumer`. The `manual` ones are yours to attest to in `CONFORMANCE.md`.

## 7. Phases

Work through these in order. Keep `AMBIGUITY-LOG.md` open throughout and add to it as soon as something comes up.

1. **Read.**
   - Read all of `spec/specification.md`, then the appendices, then the suite's README, `src/adapter.ts`, `src/nodes.ts` and `COVERAGE.md`.
   - Log ambiguities as you read, before any code exists. These first-read entries are especially valuable, so tag them `phase: read`.
2. **Design.** Write `src/lit/DESIGN.md`:
   - your answers to §4,
   - the custom element's public API (element name, attributes, properties, events, slots),
   - how the §8 state machine is represented,
   - how you will test it.

   Commit.
3. **Scaffold and wire the suite.**
   - Create the package, the Vitest browser projects, and a minimal adapter around a stub element.
   - Confirm the suite *runs*. Failing is expected at this point.
   - Record the baseline counts in `RUN-LOG.md`. Commit.
4. **Implement**, roughly in this order. Add your own unit and component tests next to each step, and commit after each.
   1. the §8 state machine as framework-free TypeScript, tested transition by transition against the table
   2. structure and regions (§8.1)
   3. positions and dialog semantics (§3, §10)
   4. submission (§6)
   5. dirty tracking (§8)
   6. close guards and close reasons
   7. focus (§8.1, Editing During Submission)
   8. responsive positions (§5, §10.1)
   9. slots and slot data (§11)
   10. lazy and debounce (§9)
5. **First full run.**
   - Once you believe the implementation is feature-complete, run the MUST suite.
   - Before fixing anything, record in `RUN-LOG.md`: the date, the pass, fail and skip counts, and every failing requirement ID with a one-line reason.
   - For every failure caused by misreading the spec, add a log entry saying what you had understood and why.
6. **Iterate** until every applicable MUST test passes. Log each round in `RUN-LOG.md`. Then run the SHOULD suite and record the results. Fix what's reasonable; note the rest as deviations.
7. **Document.**
   - Write `src/lit/README.md` covering: what it is, how to use the element (with an example), how to run the tests, and the main design decisions in brief.
   - Write `src/lit/CONFORMANCE.md` (format below).
   - Add a small playground page, `index.html`, that shows each position. Commit.

## 8. Deliverables (all in `src/lit/`)

| File | Contents |
| --- | --- |
| `src/` | The implementation: a custom element and its TypeScript types |
| `tests/` | Your unit and component tests, plus `tests/conformance/` with the adapter and the MUST and SHOULD entry files |
| `DESIGN.md` | Answers to §4, the public API, the state machine design, the test strategy |
| `AMBIGUITY-LOG.md` | The main research output (format below) |
| `RUN-LOG.md` | Every full conformance run: date, counts, failing IDs, what changed |
| `CONFORMANCE.md` | The conformance statement (format below) |
| `README.md` | Usage and development |
| `index.html` (+ entry script) | A playground |

### `AMBIGUITY-LOG.md` format

One entry per issue, numbered:

```markdown
### A-07 — <short title>
- **Where:** §8, Dirty Tracking (quote the sentence)
- **Category:** spec-ambiguous | spec-contradiction | spec-gap | spec-editorial | web-components-fit | suite
- **Severity:** blocking (could not proceed without guessing) | material (two readings give different behaviour) | minor
- **Phase:** read | design | implement | first-run | iterate
- **Question:** what was unclear
- **Readings considered:** (a) … (b) …
- **Decision:** what you did and why
- **Suggested spec change:** concrete wording, if you have one
```

Finish the log with a short summary: counts by category and severity, and the three entries you think matter most.

### `CONFORMANCE.md` format

1. **Statement:** conformance to FCS v0.2.0 for the implementation class (§1.2).
2. **Automated requirements:** the commands for the MUST and SHOULD runs, and their results (counts and skips, with the reasons for skips).
3. **Manual requirements:** a table with one row for every `manual` ID in `COVERAGE.md`. Each row gives the ID, the requirement, and your attestation (the test that shows it, or an explanation), or "Deviation" or "Does not apply" with the reason.
4. **Deviations:** any SHOULD you do not follow, or default you do not honour, with the reason.
5. **Interpretations:** places where you chose one reading of the spec. Link each to its `A-nn` log entry.
6. **Not implemented (optional features).**

## 9. Definition of done

- Every applicable test in the MUST run passes. Skips are only those the adapter's capabilities explain.
- The SHOULD run has been executed, and its results recorded.
- TypeScript type-checks with `strict`, and your own tests pass.
- `DESIGN.md`, `AMBIGUITY-LOG.md` (with its summary), `RUN-LOG.md`, `CONFORMANCE.md` and `README.md` exist and are complete.
- Nothing outside `src/lit/` has changed. `git status` shows no changes in `spec/` or `src/conformance/`.
- Your final message lists:
  - the MUST and SHOULD results,
  - the number of log entries by severity,
  - the top three spec issues,
  - any access-rule incidents.
