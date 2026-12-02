# Decisions

Each decision records the choice, the alternatives considered, the reason, and the spec sections it affects.
Entries marked `NG-nn` also have an entry in [AMBIGUITY-LOG.md](AMBIGUITY-LOG.md).

## D-01 Angular version and project shape

- **Choice:** Angular 22 (the current major), zoneless-compatible, standalone declarations only. One self-contained
  pnpm package in `src/reference-implementations/angular/` (`src/angular/` when it was written): library source in `src/`, entry `src/public-api.ts`, packaged with `ng-packagr`
  into the Angular Package Format.
- **Alternatives:** an Angular CLI workspace with `projects/`; Angular 21 LTS; no library build (source only).
- **Why:** `AGENTS.md` fixes source in `src/` and tests in `tests/`, which a CLI workspace layout fights. A workspace
  adds nothing for one library. `ng-packagr` is Angular's own way to publish a library. Peer range is `^22.0.0`.
- **Consequence:** Angular 22 needs Node 22.22.3+, 24.15+ or 26+, a higher floor than the brief's 22.18. `engines`
  states Angular's range.
- `pnpm-workspace.yaml` makes the package its own pnpm root, so installing never reaches the rest of the repository.
- **Spec:** §1.1, §10.1 (framework conventions).

## D-02 Build and test toolchain

- **Choice:** Vitest 4 browser mode (Playwright provider, Chromium) with `@analogjs/vite-plugin-angular`, compiling
  **ahead of time** (`jit: false`). `tsc` type-checks sources and tests; `ng-packagr` type-checks templates.
- **Alternatives:** `@angular/build:unit-test` (hides the Vite config that the suite's README asks us to set, and
  expects a CLI workspace); JIT compilation with `@angular/compiler` (signal inputs and queries need an extra
  transform, and templates are not type-checked).
- **Why:** it keeps a plain Vite config, which the suite needs (`server.fs.allow`, `optimizeDeps`), and tests run the
  same kind of compiled output a consumer gets.
- **One exception:** in test mode the plugin does not link Angular's own partially compiled packages, so
  `tests/setup.ts` loads `@angular/compiler` to compile those on first use.
- **Spec:** Appendix E.

## D-03 How §4 properties are declared

- **Choice:** signal inputs with the spec's names: `position`, `open`, `title`, `formKey`, `mobilePosition`,
  `footerPlacement`, `closeOnSuccess`, `preventCloseWhenDirty`, `dirtyInactivityMs`, `lazy`, `debounceMs`.
  `position` and `open` are required. An input bound to `undefined` means "not given", so the default applies.
  Boolean inputs also accept the static attribute form (`preventCloseWhenDirty`). The host removes the global
  `title` attribute so no tooltip appears (NG-04).
- **Alternatives:** decorator `@Input()`; `model()` for `open` (it would let the component write `open`, which §8
  forbids); renaming `title` to `formTitle`.
- **Why:** signal inputs are the current Angular convention. Treating `undefined` as absent lets a wrapper forward
  optional values without restating defaults (NG-05).
- **Spec:** §3, §4, §5, §8 Control Model.

## D-04 How each §4 callback is expressed

| Spec | Angular | Kind |
| --- | --- | --- |
| `onSubmit` | `[submitHandler]` (required) | function input |
| `onCloseStart` | `[closeStartHandler]` | function input |
| `onDirtyInactivity` | `[dirtyInactivityHandler]` | function input |
| `onOpenChange` | `(openChange)` emits `false`; `(closeRequest)` emits `{ reason }` just before it | outputs |
| `onDirtyChange` | `(dirtyChange)` | output |
| `onCloseComplete` | `(closeComplete)` | output |

- **Alternatives:** function inputs for all six; one `openChange` output carrying `{ open, reason }`.
- **Why:** an output cannot return a value (`onSubmit`, `onCloseStart`) and a component cannot tell whether it has
  listeners (`onDirtyInactivity`, whose presence turns behaviour on; `onCloseStart`, whose presence changes the
  transitions). The rest are notifications, so they are outputs. `openChange` emitting a boolean keeps
  `[(open)]="isOpen"` working. Input names avoid the `on` prefix, which Angular treats as an event-handler
  binding, and avoid native event names such as `submit`, which bubble to the host from the inner form.
  Handlers are called without a `this`, so consumers pass arrow functions (NG-02, NG-03).
- **Spec:** §4, §6, §8.

## D-05 How slots are expressed

- **Choice:** `ng-template` with a marker directive per slot: `fcsContent`, `fcsHeader`, `fcsFooter`,
  `fcsNotifications`. The template context is the slot data, both as `$implicit` and as named properties:
  `<ng-template fcsFooter let-formId="formId" let-requestClose="requestClose">`. Each directive declares
  `ngTemplateContextGuard`, so templates are type-checked.
- **Alternatives:** `<ng-content select>` projection (cannot receive data, is created by the parent even when
  closed, and cannot be re-created to discard values); component-type inputs; a DI context only.
- **Why:** templates are Angular's scoped slot. A directive's presence tells "provided but empty" from "absent"
  (§8.1), and the container controls when content is created and destroyed (§8, §9). Content that prefers DI can
  also inject `FcsFormContainer`, which resolves because the templates are declared inside the container element.
- **Spec:** §8 Values Between Openings, §8.1, §9, §11.

## D-06 How state and actions are exposed

- **Choice:** read-only signals `isDirty`, `isSubmitting`, `submitResult` and methods `resetDirtyBaseline()`,
  `requestClose(reason)`, `retry()`, `restart()` on the component, reached with a template reference
  (`#form="fcsFormContainer"`), `viewChild`, or injection. Slot data carries the same values as plain fields, plus
  bound action functions.
- **Alternatives:** outputs per state; an injectable store service; RxJS observables.
- **Why:** §10.1 names signal-based state for Angular. Signals compose with `computed` and `effect`, which covers
  "react to changes". Plain values in the template context avoid `isDirty()` calls in slot markup.
- **Spec:** §7, §10.1, §11.

## D-07 Change detection, render scheduling, and "flushed"

- **Choice:** `OnPush` with signals, no dependency on zone.js. State transitions run synchronously where the trigger
  happens (`ngOnChanges` for input changes, DOM listeners, promise callbacks). DOM side effects (showing the
  dialog, moving focus, capturing a baseline, finishing the exit) run after Angular has rendered
  (`afterNextRender`, `afterRenderEffect`). A deferred baseline capture runs as: microtask, `ApplicationRef.tick()`,
  microtask, capture. The second microtask lets writes that Angular itself defers (for example `NgModel`) reach the
  DOM, and microtasks finish before further user input.
- **"Flushed"** in the adapter means `ApplicationRef.whenStable()` has resolved.
- **Alternatives:** `afterNextRender` alone for recaptures (the zoneless scheduler uses a task, so input could be
  processed first); `setTimeout`.
- **Spec:** §8 Dirty Tracking, Transitions.

## D-08 How each position renders

- **Choice:** every positioned value (`center`, `left`, `right`, `top`, `bottom`) is an **overlay**: a native
  `<dialog>` opened with `showModal()`, which supplies the top layer, the inert background and modal semantics.
  `inline` is a `<div>` wrapper in the flow. Header, form and outside footer live in one "surface" element that is
  moved between the dialog and the wrapper on an inline/positioned change (`moveBefore` where available), so form
  values and element identity survive.
  - Focus is trapped by wrapping Tab and Shift+Tab; sentinel elements are not used because they would add the
    regions to the tab sequence.
  - Initial focus: `[autofocus]` inside the container, else the first focusable element in the content region,
    else the dialog.
  - Escape is handled on `keydown`: when it is a close request the default is prevented and `escape` is requested.
    The dialog has `closedby="none"`; where unsupported, `cancel` is cancelled and a platform close is undone.
  - A primary-button press and release on the backdrop requests `outside`. Inline containers ignore Escape and
    outside interaction (NG-01).
- **Alternatives:** non-blocking edge panels, or a configurable mode (permitted, not required, and doubles the focus
  behaviour to maintain); a `div[role=dialog]` with hand-written inerting; re-creating the form on a position change
  (loses values).
- **Spec:** §3, §8 Escape Key, §8.1 Accessibility, §10, §10.1.

## D-09 Dependencies beyond Angular

- **Choice:** none. `tslib` and `rxjs` are present only as Angular's own requirements; `@angular/common` supplies
  `NgTemplateOutlet`.
- **Alternatives:** `@angular/cdk` (overlay, focus trap, live announcer); a dialog component library.
- **Why:** the native dialog covers the overlay and inertness. The remaining focus work is small, and CDK's focus
  trap uses sentinel elements that conflict with "regions are not tabbable".
- **Spec:** §10.

## D-10 Styling and stylesheet delivery

- **Choice:** component styles with `ViewEncapsulation.None`, `fcs-` class prefix and `:where()` selectors so any
  consumer rule wins, themed through CSS custom properties. Angular injects the styles with the component, so
  neither consumers nor the adapter import a stylesheet.
- **Alternatives:** a separate CSS file (can be forgotten, and placement depends on it); emulated encapsulation
  (consumers would need `::ng-deep`).
- **Spec:** §3, §8.1 Button order.

## D-11 Unique ids

- **Choice:** `fc-<random>-<counter>-form` and `-title`: a module counter plus a random token per instance.
- **Alternatives:** a counter alone (collides between separately bundled applications on one page); `APP_ID` plus a
  counter (the same default in every application); `crypto.randomUUID` (needs a secure context).
- **Spec:** §8.1.

## D-12 Observing the mobile breakpoint

- **Choice:** `matchMedia('(width < <breakpoint>px)')`, read synchronously at construction and watched for changes.
  Default 768, configurable through `provideFormContainer({ mobileBreakpoint })`.
- **Alternatives:** a `resize` listener on `innerWidth`; CSS-only switching (cannot change dialog/inline semantics);
  CDK `BreakpointObserver`.
- **Why:** range syntax states "strictly less than" exactly, with no fractional-pixel gap.
- **Spec:** §5, §10.1.

## D-13 Mapping `NodeSpec` slot content in the adapter

- **Choice:** a test-only directive (`fcsNodes`) in the adapter that renders the specs with `Renderer2` and patches
  them in place by position and tag. It only calls `setAttribute`/`removeAttribute`, never sets properties. It calls
  the suite's renderer when the slot data or the consumer's render version changes.
- **Alternatives:** a recursive template with `@switch` on tags (cannot create arbitrary tags or arbitrary
  attributes); `innerHTML` (re-creates elements, losing edits).
- **Spec:** §11.

## D-14 The adapter's `mount`, `update`, `state`, `actions`, `flush`, `unmount`

- `mount`: `createApplication()` with zoneless change detection, `createComponent` of a consumer-style host
  component into the suite's host element, `attachView`, then wait until stable.
- `update`: merge the changes into the host's `props` signal and bump a render version, both synchronously; return
  `whenStable()`.
- `state` / `actions`: read the container's public signals and call its public methods through `viewChild`.
- `flush`: `whenStable()`.
- `unmount`: `app.destroy()`.
- **Alternatives:** `TestBed` (its fixture change detection differs from a running application).
- **Spec:** §7.

## D-15 Public API and packaging

- **Choice:** package `@form-container-protocol/angular` exporting `FcsFormContainer`, the four slot directives,
  `FCS_SLOTS` (all four, for `imports`), `provideFormContainer`, and the §4/§6 types.
- **Alternatives:** an `NgModule`; secondary entry points.
- **Spec:** §4.

## D-16 Content rendering and `lazy`

- **Choice:** slot content exists only from an opening until `closed` is reached, whatever `lazy` is. Each opening
  and restart re-creates it. `lazy` is accepted and changes nothing: `lazy=true` asks for exactly this, and with
  `lazy=false` early rendering is only permitted.
- **Alternatives:** pre-render when `lazy=false` and keep content while closed (values would then have to be
  discarded separately, for no user-visible gain).
- **Spec:** §8 Values Between Openings, §9.

## D-17 Dirty tracking source and listeners

- **Choice:** `new FormData(form)` for both submit data and dirty comparison (no form-library integration).
  `input`, `change` and `reset` are observed in both the capture and bubble phases of the form, so non-bubbling
  events are seen and values written by content listeners are included.
- **Alternatives:** integrating Angular reactive or signal forms as the value source (a second source to keep in
  step; optional under §6). Reactive and template-driven forms still work as consumer tools inside the content slot.
- **Spec:** §6 Submit Data, §8 Dirty Tracking, §10.1.

## D-18 Default texts

- **Choice:** English defaults (`Form`, `Save`, `Cancel`, `Try again`, and a generic failure message) overridable
  through `provideFormContainer({ labels })`.
- **Alternatives:** per-instance label inputs; `$localize` (needs `@angular/localize` in every consumer).
- **Spec:** §6, §8.1.

## D-19 Reporting handler failures

- **Choice:** an exception or rejection from `submitHandler` or `closeStartHandler` is passed to Angular's
  `ErrorHandler` as well as being handled as the spec says.
- **Why:** swallowing it makes consumer bugs invisible. Users see only the generic message.
- **Spec:** §6 Exception Handling, §8 #7.

## D-20 Where the logic lives

- **Choice:** the §8 state machine is in `form-container.ts`; DOM placement and focus are in `presentation.ts` and
  `focus.ts`; value comparison, timers, result interpretation, messages, Escape rules and position resolution are
  small framework-light modules.
- **Alternatives:** a separate state-machine service driving a thin component.
- **Why:** every transition reads inputs and emits outputs of the component, so a service would mostly forward them.
- **Spec:** §8.

## D-21 Holding focus and edit prevention

- **Choice:** the content region gets `inert` only while a submission is an unsettled promise. If focus was in the
  content, or is lost in the render that shows the submission, the container element takes it (an inline wrapper has
  `tabindex="-1"` only while it does). Focus returns to the earlier element on `idle` unless the user has moved
  elsewhere (NG-09, NG-13). Notifications and footer are never inert.
- **Alternatives:** disabling controls (removes them from the form data); `inert` for returned values too (nothing
  can be typed during synchronous code, and it would move focus for no reason).
- **Spec:** §8 Editing During Submission.

## D-22 Verifying the packaged library

- **Choice:** the tests import the sources through `src/public-api.ts`. The `ng-packagr` output was checked once by
  hand: a throwaway consumer app, built for production with template type checking, then driven in Chromium.
- **Alternatives:** running the suite against the built package, which this toolchain cannot do because it does not
  link published Angular libraries in test mode.
- **Spec:** none.
