# Form Container Specification

_A framework-agnostic web specification for form workflows across dialogs, side panels, drawers, and inline forms._

FormContainer standardizes the behavior surrounding forms: dirty tracking, submission, unsaved-changes protection, accessibility, close behavior, and state exposure. It allows the same workflow to be presented in different ways without changing how the form behaves.

---

## 🚧 Draft Spec - Feedback Welcome

This branch contains a draft of the Form Container Specification.

We're actively seeking feedback from framework authors, accessibility experts, UI architects, and application developers.

Please share thoughts via GitHub Issues or Discussions.

> **Note:** This is a working draft and subject to change.

---

## 🚀 Why This Exists

The web platform already standardizes many layers of form behavior:

- HTML forms
- FormData
- DOM events
- Focus management
- WAI-ARIA semantics

UI libraries standardize presentation patterns:

- Dialogs
- Drawers
- Sheets
- Side panels
- Inline editors

What remains largely application-specific is the form workflow itself:

- When is a form dirty?
- What happens when a submission succeeds, fails, or is blocked?
- How are unsaved changes handled?
- How are duplicate submissions prevented?
- What happens when responses arrive out of order?
- How are submission results exposed to the UI?

As a result, most applications rebuild the same behavior repeatedly across different containers.

FormContainer defines a common contract for that layer.

It does **not** replace forms, dialogs, accessibility guidance, validation libraries, or design systems. It standardizes how the workflow surrounding a form behaves.

---

## 📐 Core Principles

### Form-first architecture

The workflow is the abstraction. Dialogs, drawers, side panels, and inline forms are presentation choices.

### Contract over pattern

Common form behaviors are defined once as a reproducible, testable contract.

### Accessibility-first

Aligns with ARIA roles, dialog guidance, and WCAG requirements.

### Framework-neutral on the web

Defined in terms of HTML forms, FormData, DOM events, focus, and ARIA rather than any individual framework.

### Composable

Allows design systems and applications to maintain their existing visual design while sharing the same behavioral model.

### LLM-friendly

An LLM that generates a form uses a component whose lifecycle, accessibility, and submission behavior are already specified and tested, so it does not have to build that behavior, or forget to. It writes `onSubmit` and picks a position; close guards, stale-submission handling, focus management, and error announcements come with the component.

Reference implementations are currently provided for:

- shadcn-vue
- shadcn (React)
- Angular
- Lit Web Components

---

## 📁 Repository Structure

```text
/index.html                       # Landing page: what FormContainer is, with a live demo
/spec/                            # Canonical specification and appendices A–K
/src/conformance/                 # Conformance suite for implementations
/src/reference-implementations/   # Reference implementations
/src/consumers/                   # Example consuming applications
/src/tour/                        # Guided problem-first learning tour
/docs/                            # FAQ, changelog, diagrams, summaries, and history
```

### New here?

Open `index.html` in a browser for an overview of the mental model, architecture, and interactive demo.

---

## 📜 Specification

The specification defines a behavioral contract rather than a visual component.

It covers:

- Position-based containers
- Form lifecycle management
- Dirty tracking
- Submission contracts
- Accessibility requirements
- Responsive positioning
- State exposure
- Slots and composition
- Conformance requirements

The full specification is available at:

➡️ `spec/specification.md`

See the appendices for migration guides, implementation examples, mental models, testing guidance, and accessibility mapping.

---

## 🧪 Implementations

### Reference Implementations

Reference implementations exist both as examples for library authors and as installable starting points for application teams.

```text
src/reference-implementations/shadcn-vue
src/reference-implementations/shadcn
src/reference-implementations/lit
src/reference-implementations/angular
```

### Consumer Examples

Example applications demonstrate how the implementations are used in practice.

```text
src/consumers/shadcn-vue
src/consumers/shadcn
src/consumers/angular
```

Including:

- vee-validate + zod integration

### One Specification, Multiple Implementations

Each implementation follows the same specification-defined contract:

- Lifecycle
- Dirty tracking
- Submission behavior
- Accessibility requirements
- State exposure
- Position semantics

The goal is behavioral consistency across frameworks, rather than API parity for a particular framework.

---

## 🧠 Mental Model

Most UI libraries are container-first:

```text
Dialog
└─ Form

Drawer
└─ Form

Sheet
└─ Form
```

FormContainer is form-first:

```text
Form Workflow
├─ Dialog
├─ Drawer
├─ Side Panel
└─ Inline Form
```

The workflow becomes the reusable abstraction.

Presentation becomes a choice.

See `spec/appendices/F-mental-model.md` for a deeper explanation.

---

## ✅ Conformance

Use `src/conformance` to verify whether an implementation follows the specification.

The suite is framework-agnostic:

1. Implement a small adapter.
2. Run the tests against a real browser.
3. Verify behavior against specification requirements.

Some requirements require human review and cannot be fully automated.

See:

```text
src/conformance/COVERAGE.md
spec/appendices/E-testing-guidelines.md
spec/appendices/I-compliance-checklist.md
```

---

## 🤝 Contributing

Feedback, critique, implementation experience, and alternative implementations are all welcome.

See `CONTRIBUTING.md` for contribution guidelines.

---

## 🗓️ History

See `docs/History.md`.

### v0.9.0 Draft (Current)

Resolved ambiguities discovered by independent Lit and Angular implementations

Added:

- Appendix K (custom elements)
- `formKey`
- `restart()`
- `retry()`
- submit details
- dirty inactivity tracking
- support for custom form values (`getValues`, `valuesEqual`, `notifyValueChange()`)

See `docs/CHANGELOG.md` for details.

### Planned

- v1.0 stable release following community review and implementation feedback

---

## 📄 License & Attribution

Licensed under the Apache 2.0 License.

When referencing the specification, please cite:

> **Form Container Specification (FCS) — Richard Russoniello, 2025**

---

## 🧭 Learn More

```text
docs/specification-at-a-glance.md
docs/FAQ.md
docs/CHANGELOG.md
spec/appendices/F-mental-model.md
spec/appendices/C-migration-guide.md
```
