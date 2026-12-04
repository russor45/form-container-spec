# 🛠️ Contributing to the Form Container Specification

Welcome! We're thrilled you're interested in contributing to the Form Container Specification — a framework-agnostic, accessible, and LLM-friendly contract for form containers on the web. This project aims to unify modal, side-panel, and inline form patterns across web frameworks. Whether you're here to refine the spec, improve reference implementations, or enhance documentation, your input is valued.

---

## 📦 Repository Structure

- `README.md` — Overview and goals
- `spec/` — The specification and its appendices
- `docs/` — Extended documentation, mental models, migration guides
- `docs/HISTORY.md` — Versioned evolution of the specification
- `src/examples/` — Reference implementations (e.g., ShadCN Vue)
- `src/tour/` — A Tour of FormContainer: guided, problem-first lessons on a real implementation
- `tests/` — Specification compliance tests

---

## 🚀 How to Contribute

### 1. Fork & Clone

```bash
git clone https://github.com/your-username/form-container-spec.git
cd form-container-spec
```

### 2. Create a Branch

```bash
git checkout -b feat/your-feature-name
```

Use semantic branch naming:
- `feat/` — New spec feature or implementation
- `fix/` — Bug fix or compliance correction
- `docs/` — Documentation updates
- `refactor/` — Non-breaking structural changes

### 3. Make Your Changes

- Follow spec formatting conventions [spec/README.md](spec/README.md)
- Ensure accessibility contracts are preserved
- Update tests and examples if applicable

### 4. Commit Guidelines

Use conventional commits:

```bash
git commit -m "feat(spec): add slot contract for trigger responder"
```

### 5. Push & Open a PR

```bash
git push origin feat/your-feature-name
```

Then open a Pull Request with:
- Clear description of changes
- Rationale and references (e.g., WCAG, ARIA, Radix)
- Any migration or compatibility notes

---

## ✅ Contribution Checklist

Before submitting a PR:

- [ ] Spec changes follow semantic structure
- [ ] Reference implementations are updated
- [ ] Accessibility and ARIA roles are validated
- [ ] Tests pass locally
- [ ] Documentation is updated (if needed)

---

## 🧠 Areas You Can Contribute

- 📘 Spec refinement and edge case coverage
- 🧪 Accessibility testing and WCAG alignment
- 🧱 Reference implementations (Vue, React, Svelte)
- 📚 Documentation, mental models, migration guides
- 🧩 LLM-friendliness: documentation for LLMs, and evaluations of forms that LLMs generate with and without the specification

---

## 🤝 Code of Conduct

We follow the [Contributor Covenant](https://www.contributor-covenant.org/) to ensure a respectful and inclusive environment. Please be kind, constructive, and open to feedback.

---

## 📬 Questions or Feedback?

Open an issue or reach out via [Discussions](https://github.com/russor45/form-container-spec/discussions). We welcome critique, questions, and strategic input.

---

Thank you for helping shape the future of scalable, accessible UI architecture!