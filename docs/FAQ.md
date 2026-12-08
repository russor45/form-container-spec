# ❓ Frequently Asked Questions (FAQ)

This FAQ addresses common questions about the Form Container Specification — a framework-agnostic, accessible contract for managing modal, side-panel, and inline form interactions on the web.

---

## 💡 What is the Form Container Specification?

The Form Container Specification defines a semantic contract for form-related UI patterns. It abstracts interaction boundaries (e.g., modal, drawer, inline) into a unified, accessible structure that can be implemented across frameworks.

---

## 🧱 What problems does it solve?

- Fragmented form patterns across libraries
- Inconsistent accessibility and ARIA role usage
- High cognitive overhead for developers
- Generated code, including code written by LLMs, that omits or reinvents form container behavior

---

## 🧪 Is it framework-specific?

No. The specification is **framework-agnostic on the web**: any web UI framework can implement it. Reference implementations exist for Vue (shadcn-vue) and React (shadcn), and others (Svelte, Web Components) are planned.

---

## 📱 Does it apply to native mobile or desktop apps?

Not in this version. The requirements are written in terms of web platform features: the `<form>` element, `FormData`, DOM events, focus and WAI-ARIA. Native UI platforms, such as WinUI, iOS and Android, and frameworks that render to them, such as React Native and Flutter, are out of scope. The lifecycle, submission contract and state model do not depend on the web, so native bindings may be defined in a later version.

---

## 🧩 What are the core components?

- **Container** — Defines the boundary and lifecycle of the form
- **Trigger** — Initiates the form interaction
- **Responder** — Handles submission, cancellation, or dismissal
- **Slot Contracts** — Formalized regions for content, actions, and feedback

---

## ♿ How does it support accessibility?

- Aligns with [WCAG 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/) and ARIA best practices
- Includes role mappings for modal, dialog, alertdialog, and form regions
- Supports keyboard navigation, focus traps, and screen reader semantics

---

## 🤖 How is it LLM-friendly?

When an LLM writes a form container from scratch, it tends to get the visible parts right and miss the behavior: blocking close when there are unsaved changes, ignoring a stale submission after the container reopens, keeping the cancel button from submitting, locking fields during submission, announcing errors, and returning focus.

With a conforming component, that behavior is already specified and tested. The LLM picks a `position`, writes `onSubmit`, and returns a `SubmitResult`. It has fewer decisions to make and fewer things to forget, and every form it writes behaves the same, whatever the position or framework. The reference implementations also print development warnings for consumer mistakes they can detect, which a coding agent reads and corrects.

The LLM needs the component's documentation in its context, such as the reference implementation's README, because the specification is not part of its training data.

---

## 📦 How do I implement it?

- Start with the [Reference Implementation](../src/reference-implementations/shadcn-vue/README.md)
- Follow the [Spec](../spec/specification.md) and [Appendices](../spec/appendices/)
- Use the [Compliance Checklist](../spec/appendices/I-compliance-checklist.md) to validate your implementation

---

## 🔄 Can I use it with existing design systems?

Yes. The specification is compatible with Radix, Material, Carbon, and other systems. Migration guides are available to help bridge legacy patterns.

---

## 📝 Can I use a form library / keep values in state?

Yes. By default the container reads the controls in its `<form>`, so a library whose fields are named native controls needs nothing extra for submission. If your values live elsewhere, such as in component state or a form library's instance, use [custom form values](../spec/specification.md#custom-form-values): `getValues` returns them, `valuesEqual` optionally says what counts as a change, and `notifyValueChange()` reports a change made through code.

The feature is optional, so check your implementation: the shadcn-vue and Lit reference implementations support it, and the Angular and shadcn React ones do not.

---

## 🧠 How do I contribute?

See [CONTRIBUTING.md](../CONTRIBUTING.md) for guidelines. We welcome spec refinements, accessibility audits, new implementations, and documentation improvements.

---

## 🗓 What's the roadmap?

- **v1.0** — Stable release with ShadCN Vue reference

---

## 📬 Who maintains this specification?

The specification is maintained by a community of UI architects, accessibility experts, and design system contributors. For questions or feedback, open a [Discussion](https://github.com/russor45/form-container-spec/discussions).
