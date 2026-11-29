#  Form Container Protocol

A framework-agnostic protocol for orchestrating accessible, agentic form containers across modal, inline, and side-panel contexts. Designed to unify interaction boundaries, reduce cognitive overhead, and enable LLM-friendly automation.

---

## 🚧 Draft Spec - Feedback Welcome

This branch contains a **draft of the Form Container Protocol spec**.  
We're actively seeking feedback from framework authors, accessibility experts, and UI architects.  
Please share thoughts via [GitHub Issues](https://github.com/russor45/form-container-protocol/issues) or [Discussions](https://github.com/russor45/form-container-protocol/discussions).

> Note: This is a working draft and subject to change.

---

## 🚀 Purpose

This protocol formalizes the behavioral contract for form containers—how they open, submit, close, and communicate state—without prescribing implementation details. It empowers design systems to remain flexible while ensuring consistency, accessibility, and composability.

---

## 📐 Core Principles

- Protocol over pattern: Abstracts common form behaviors into a reproducible contract.
- Accessibility-first: Aligns with ARIA roles and WCAG standards.
- Slot-aware: Supports declarative slot contracts for header, body, footer, and affordances.
- Agentic orchestration: Enables automation and LLM integration via predictable state flows.
- Framework-neutral: The contract is not tied to any UI framework. Reference implementations are provided for shadcn-vue and for shadcn (React).

---

## 📁 Repository Structure

```text
/spec/                            # Canonical spec and appendices
/src/conformance/                 # Conformance suite for any implementation
/src/reference-implementations/   # Reference implementations (shadcn-vue, shadcn)
/src/consumers/                   # Example applications that use them
/docs/                            # Protocol at a glance, FAQ, changelog
```

---

## 📜 Specification

The full protocol is defined in [spec/protocol.md](spec/protocol.md), covering:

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

**Consumer examples**, for application developers using one:

- [shadcn-vue app](src/consumers/shadcn-vue), installed from the registry item
- [shadcn app](src/consumers/shadcn) (React), installed from the registry item

---

## 🧠 Mental Model

Form containers are treated as orchestrators—not just wrappers. They expose a predictable interface for agents and humans alike, enabling automation, accessibility, and composability without sacrificing flexibility.

See [Appendix F](spec/appendices/F-mental-model.md) for a deep dive.

---

## ✅ Conformance

Check your implementation against the protocol with the **[conformance suite](src/conformance)**. It is framework-agnostic: you write a small adapter, and it tests the rendered DOM in a real browser.

Some requirements can't be tested automatically; the [coverage table](src/conformance/COVERAGE.md) marks them. See [Appendix E](spec/appendices/E-testing-guidelines.md) for what passing means, and [Appendix I](spec/appendices/I-compliance-checklist.md) for the manual checklist.

---

## 🤝 Contributing

We welcome feedback, critique, and reference implementations. See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

---

## 🗓️ [History](docs/History.md)

Evolution, milestones, and version rationale.

- **August 2025** — Initial public release (v0.1.0 draft).
- **Planned** — v1.0 stable release after community review.

---

## 📄 License & Attribution

This project is licensed under the **Apache 2.0 License** — you are free to use, modify, and distribute, but **must provide attribution** to the original author.
When referencing this protocol, please cite:

> Form Container Protocol — Created by Richard, 2025


---

## 🧭 Learn More

- [Protocol at a Glance](docs/protocol-at-a-glance.md)
- [FAQ](docs/FAQ.md)
- [Changelog](docs/CHANGELOG.md)
