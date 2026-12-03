# HISTORY

Milestones and the rationale for each version. For the full list of changes, see the [changelog](CHANGELOG.md).

## v0.9.0 — Draft (current)
- Tested the specification by building two clean-room implementations, Lit and Angular, from the specification alone, and by trying a vee-validate + zod form in the shadcn-vue consumer. Their ambiguity logs drove this revision.
- Added Appendix K on implementing FCS as a custom element.
- Added `formKey` and `restart()`, a `retry()` action, submit details (`{ submitter }`), and opt-in dirty inactivity.
- Tightened Escape handling, deferred baseline captures, focus during submission, and position changes while open.
- Renamed the repository to `form-container-spec` and published packages under the `@form-container-spec/*` scope.

## v0.2.0 — Draft
- Renamed from the Form Container Protocol (FCP) to the Form Container Specification (FCS), now at `spec/specification.md`.
- Added the conformance section, the lifecycle state machine with close guards, `CloseReason`, `submitResult`, and region requirements.
- Scoped the specification to the web platform: framework-agnostic among web UI frameworks, with native platforms out of scope.

## v0.1.0 — Initial Draft (2025-08-24)
- Defined core protocol boundaries: container, trigger, responder
- Established accessibility primitives and ARIA role mapping
