# Form Container Specification

A framework-agnostic web specification for accessible form containers across modal, inline, and side-panel contexts. Designed to unify interaction boundaries, reduce cognitive overhead, and give developers and LLMs a component whose behavior is already built and tested.

---

## 🚧 Draft Spec - Feedback Welcome

This branch contains a **draft of the Form Container Specification**.  
We're actively seeking feedback from framework authors, accessibility experts, and UI architects.  
Please share thoughts via [GitHub Issues](https://github.com/russor45/form-container-spec/issues) or [Discussions](https://github.com/russor45/form-container-spec/discussions).

> Note: This is a working draft and subject to change.

---

## 🚀 Purpose

This specification formalizes the behavioral contract for form containers—how they open, submit, close, and communicate state—without prescribing implementation details. It empowers design systems to remain flexible while ensuring consistency, accessibility, and composability.

---

## 📐 Core Principles

- Contract over pattern: Abstracts common form behaviors into a reproducible, testable contract.
- Accessibility-first: Aligns with ARIA roles and WCAG standards.
- Slot-aware: Supports declarative slot contracts for header, body, footer, and affordances.
- LLM-friendly: An LLM that generates a form uses a component whose lifecycle, accessibility and submission behavior are already specified and tested, so it does not have to build that behavior, or forget to. It writes `onSubmit` and picks a `position`; close guards, stale-submission handling, focus and error announcements come with the component.
- Framework-neutral on the web: The contract is not tied to any web UI framework. It is defined in terms of the DOM, HTML forms and ARIA, so it targets browsers, not native UI platforms. Reference implementations are provided for shadcn-vue, for shadcn (React), as a Lit custom element and as an Angular standalone component.

---

## 📁 Repository Structure

```text
/index.html                       # Landing page: what FormContainer is, with a live demo
/spec/                            # Canonical spec and appendices A–K
/src/conformance/                 # Conformance suite for any implementation
/src/reference-implementations/   # Reference implementations (shadcn-vue, shadcn, lit, angular)
/src/consumers/                   # Example applications that use them (shadcn-vue, shadcn, angular)
/docs/                            # Specification at a glance, FAQ, changelog, history, diagrams
```

New here? Open [index.html](index.html) in a browser for a developer-facing overview and an interactive demo.

---

## 📜 Specification

The full specification is in [spec/specification.md](spec/specification.md), covering:

- §1–2: Purpose, conformance and scope
- §3: Position-based containers
- §4: API contract
- §5: Responsive positioning
- §6: Submission contract
- §7: State exposure
- §8: Container lifecycle
- §8.1: Region requirements, including accessibility and focus
- §9: Performance behavior
- §10: Implementation requirements and guidelines
- §11: Slots
- §12: Versioning

See appendices for migration guides, mental models, and implementation examples.

---

## 🧪 Implementations

**[Reference implementations](src/reference-implementations)**, for library authors building a `FormContainer` and for application developers installing one:

- [shadcn-vue registry item `form-container`](src/reference-implementations/shadcn-vue)
- [shadcn (React) registry item `form-container`](src/reference-implementations/shadcn)
- [Lit custom element `<fcs-form-container>`](src/reference-implementations/lit)
- [Angular standalone component `FcsFormContainer`](src/reference-implementations/angular)

**Consumer examples**, for application developers using one:

- [shadcn-vue app](src/consumers/shadcn-vue), installed from the registry item, with a vee-validate + zod form
- [shadcn app](src/consumers/shadcn) (React), installed from the registry item
- [Angular app](src/consumers/angular), with the component copied in from the reference

---

## 🧠 Mental Model

Form containers are treated as orchestrators—not just wrappers. They expose the same predictable interface in every position and framework, so whoever writes the form, a developer or an LLM, gets consistent behavior, accessibility, and composability without sacrificing flexibility.

See [Appendix F](spec/appendices/F-mental-model.md) for a deep dive.

---

## ✅ Conformance

Check your implementation against the specification with the **[conformance suite](src/conformance)**. It is framework-agnostic: you write a small adapter, and it tests the rendered DOM in a real browser.

Some requirements can't be tested automatically; the [coverage table](src/conformance/COVERAGE.md) marks them. See [Appendix E](spec/appendices/E-testing-guidelines.md) for what passing means, and [Appendix I](spec/appendices/I-compliance-checklist.md) for the manual checklist.

---

## 🤝 Contributing

We welcome feedback, critique, and reference implementations. See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

---

## 🗓️ [History](docs/History.md)

Evolution, milestones, and version rationale.

- **August 2025** — Initial public release (v0.1.0 draft), as the Form Container Protocol.
- **v0.2.0 draft** — Renamed to the Form Container Specification; added the conformance section, lifecycle state machine, close reasons and region requirements.
- **v0.9.0 draft (current)** — Resolves the ambiguities found by clean-room Lit and Angular implementations; adds Appendix K (custom elements), `formKey`/`restart()`, `retry()`, submit details and dirty inactivity. See the [changelog](docs/CHANGELOG.md).
- **Planned** — v1.0 stable release after community review.

---

## 📄 License & Attribution

This project is licensed under the **Apache 2.0 License** — you are free to use, modify, and distribute, but **must provide attribution** to the original author.
When referencing this specification, please cite:

> Form Container Specification — Created by Richard, 2025

---

## 🧭 Learn More

- [Specification at a Glance](docs/specification-at-a-glance.md)
- [FAQ](docs/FAQ.md)
- [Changelog](docs/CHANGELOG.md)
