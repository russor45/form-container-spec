# Brief: clean-room Angular implementation of FCS v0.9.0

You are building an Angular implementation of the Form Container Specification (FCS) v0.9.0 from the specification and its conformance suite alone. This is a clean-room exercise: its value depends on your never seeing any other implementation. Equally important is a precise record of every point where the specification made you guess.

## 1. Access rules

These rules are strict. A transcript audit checks every tool call afterwards.

### You may read

- `spec/` — the specification and all its appendices (A–K)
- `src/conformance/` — the suite: README, `COVERAGE.md`, `src/` (adapter interface, requirements, fixtures, every suite file), `scripts/`, `self-test/`, configs
- `AGENTS.md` at the repo root
- `src/angular/` — this brief and your own work
- public documentation for Angular, Vitest, Vite, TypeScript, Node and any library you choose to evaluate

### You must not read, list, search or open

Everything else in the repository, and in particular:

- `src/reference-implementations/` (all of it)
- `src/consumers/` (these contain copies of the reference implementations)
- `docs/` (all of it, including `docs/CHANGELOG.md` and `docs/superpowers/`)
- `project-documentation/`, `.roo/`, `README.md`, `CONTRIBUTING.md`
- git history: no `git log -p`, `git show`, `git diff` against other branches or commits, `git blame`, or checking out other refs. `git status`, `git add`, `git commit`, and `git diff` of your own uncommitted changes are fine.
- any copy of this project outside the repo: do not search the web or GitHub for "Form Container Specification", "form-container-protocol", or the spec's prop names

Some allowed files link to forbidden ones (the conformance README links to three reference adapters; Appendix E shows a `cd` into a reference folder). **Do not follow those links.**

### Tool discipline

- Every Grep and Glob call names a `path` inside an allowed location. Never search from the repo root or with no path.
- Do not use any `gitnexus` tool or skill: its index covers the forbidden code.
- If you start a subagent, its prompt must repeat §1 in full, and it may only touch allowed paths. Prefer not to start subagents on this repo at all.
- If forbidden content reaches you anyway (a tool result, an injected context, a mistake), stop reading it, do not use it, and record the incident in `AMBIGUITY-LOG.md` under "Access incidents": what you saw, how, and what in your work it might have influenced.

## 2. What to build

An Angular implementation of FCS v0.9.0 that:

- meets every MUST of §3–§11 that applies to it,
- meets the SHOULDs where it reasonably can, and records the ones it does not and why,
- passes the conformance suite's MUST run for every test that applies to it, and reports its SHOULD run.

Layout, following `AGENTS.md`: source in `src/angular/src/`, tests in `src/angular/tests/`. The conformance adapter and its test files live under `src/angular/tests/conformance/`. Run the MUST and SHOULD levels as separate test files or projects, as the suite's README describes. Add your own unit and component tests for behaviour the suite does not cover, or covers only as "manual".

Constraints:

- Do not modify anything outside `src/angular/`. In particular, never edit `spec/` or `src/conformance/`. You may install the suite's dependencies (`pnpm install` in `src/conformance/`), but do not change its tracked files.
- The adapter uses the implementation only through the public API a consumer would use. No test-only hooks into internal state, and no special-casing of suite tests.
- If you believe the suite contradicts the spec, or cannot express something Angular needs, do not work around it. Log it (§4) and move on.
- Use pnpm. Node ≥ 22.18.

## 3. Decisions you must make and record

Record each one in `src/angular/DECISIONS.md`: the choice, the alternatives you considered, why you chose it, and the spec sections it affects. Decide these yourself, from the spec and Angular's documentation.

1. Angular version and project shape (workspace, library, packages, build tool).
2. Build and test toolchain: how Angular components compile and run under Vitest 4 browser mode, as the suite requires.
3. How the §4 properties are declared on the component.
4. How each §4 callback is expressed in the Angular API.
5. How slots (§11) are expressed, and how slot data reaches them.
6. How state and actions (§7) are exposed, so that a consumer can read them and react to changes.
7. Change detection and render scheduling, and what "flushed" means for your adapter.
8. How each position renders (§3, §10): overlay versus non-blocking, focus handling, the inert background, Escape, and outside interaction.
9. Which dependencies you take beyond Angular itself, if any.
10. Styling, and how the stylesheet is delivered to consumers and to the adapter.
11. How unique IDs are generated.
12. How the mobile breakpoint is observed (§5).
13. How the adapter maps the suite's `NodeSpec` slot content to Angular, so that `attrs` render as attributes, never properties.
14. How the adapter implements `mount`, `update`, `state`, `actions`, `flush` and `unmount`.
15. Public API and packaging: what a consumer imports and how they use it.

Add any further decision that you find you had to make.

## 4. Ambiguity log

Keep `src/angular/AMBIGUITY-LOG.md`. **Write each entry at the moment you have to guess, not afterwards from memory.** Number the entries NG-01, NG-02, …. Each entry has:

- **Where:** section and a short quote of the text in question.
- **Question:** what the text does not settle.
- **Kind:** spec gap · spec contradiction · spec unclear wording · suite vs spec mismatch · suite limitation for Angular · Angular-specific mapping.
- **Options:** the readings you considered.
- **Choice and why.**
- **Decided by the suite?** Yes, with the test name, or no.
- **Would another implementer plausibly choose differently?** Yes or no, and why.
- **Suggested spec fix:** one sentence, if you have one.

Also note where the spec was clear but hard to find or easy to misread. End the log with an "Access incidents" section, even if it is empty.

## 5. Process

1. Read `spec/specification.md` in full, then every appendix. Then read the suite: its README, `src/adapter.ts`, `src/requirements.ts`, `COVERAGE.md`, and the suite files.
2. Write the first `DECISIONS.md` before writing implementation code.
3. Build incrementally. Get a minimal mount through the adapter working early, then work requirement by requirement.
4. Commit as you go on the current branch (`clean-room/angular`), in small conventional commits with the scope `angular`, for example `feat(angular): dirty tracking`. Do not push, and do not switch branches.

## 6. Done

You are done when all of the following hold:

- The MUST run passes for every test that applies, or you have stopped with a recorded reason for each failing test.
- The SHOULD run has been run and its results recorded.
- Type checking and your own tests pass.
- These files exist in `src/angular/`:
  - `README.md`: how a consumer installs and uses the component, and how to run every test.
  - `DECISIONS.md`
  - `AMBIGUITY-LOG.md`
  - `CONFORMANCE.md`: MUST and SHOULD pass, fail and skip counts; each skipped or failing test and why; your capability values; and, for each **manual** item in `COVERAGE.md`, whether you meet it and how.

Finish with a short summary: the conformance counts, the five ambiguities that cost you the most, and any access incidents.
