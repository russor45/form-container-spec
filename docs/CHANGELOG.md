# 📦 CHANGELOG

All notable changes to the Form Container Specification will be documented in this file.

---

## [Unreleased] — v0.2.0 draft
### Added
- Conformance section (§1.2): RFC 2119/8174 keywords, implementation and consumer conformance classes, normative vs. informative content.
- Lifecycle state machine (§8): states, a transition table, close guards and their order, dirty tracking, and late settlement.
- `CloseReason`, passed to `onOpenChange` (second argument) and to `onCloseStart`.
- `submitResult` state (§7), and slot data (`formId`, `isDirty`, `isSubmitting`, `submitResult`) (§11).
- Region structure (§8.1): a single `<form>` with an `id`, no landmark roles on regions, and a persistent notifications live region.
- A provided slot that renders nothing is not absent, so no default replaces it (§8.1).
- `footerPlacement` (`insideForm` | `outsideForm`).
- A consumer SHOULD: with a custom `notifications` slot, tell assistive technologies when a submission fails or is blocked (§6).
- Appendix D pattern for loading values after opening (informative).

### Changed
- Renamed from Form Container Protocol (FCP) to **Form Container Specification (FCS)**. The document is now `spec/specification.md`, and conformance requirement IDs start with `FCS-` instead of `FCP-`. Requirements are unchanged.
- The scope is stated as the web platform (§1, §1.2, §2): the specification is framework-agnostic among web UI frameworks, and native UI platforms are out of scope.
- The LLM-friendly claim (§1.1) is stated as what it means: an LLM that generates a form gets specified, tested behavior from the component instead of building it.
- When `mobilePosition` is unset, the default mobile mapping now applies. Set `mobilePosition` equal to `position` to opt out.
- The mobile breakpoint is a configurable default (768px) instead of a fixed value.
- A `void` return from `onSubmit` is defined as success. Thrown errors and rejections are defined as `error`.
- The Cancel button and other close requests go through close guards. A success-close does not.
- Slot `body` renamed to `content`.

### Removed
- **Breaking:** the `pending` `SubmitResult` status. An unsettled promise from `onSubmit` already represents an in-progress submission (`isSubmitting`).
- `role="contentinfo"` and `role="heading"`/`aria-level` guidance for the footer and header regions.

---

## [v0.1.0] — 2025-07-01
### Added
- Initial draft of the spec, as the Form Container Protocol
- Defined core interaction boundaries
- Created repo structure and documentation scaffolding