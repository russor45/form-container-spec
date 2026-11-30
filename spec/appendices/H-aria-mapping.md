## Appendix H: Position-to-ARIA Pattern Mapping

| Position         | Common Pattern               | WAI-ARIA Authoring Practices Reference                                  | Key Accessibility Requirements                                                           |
| ---------------- | ---------------------------- | ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `center`         | Modal Dialog                 | [Dialog (Modal)](https://www.w3.org/WAI/ARIA/apg/patterns/dialogmodal/) | Dialog role (or `alertdialog` for urgent confirmations), exposed as modal, focus trap, ESC to close, restore focus on close.  |
| `left` / `right` | Sidebar | Overlay: [Dialog (Modal)](https://www.w3.org/WAI/ARIA/apg/patterns/dialogmodal/); non-blocking: [Dialog (Non-Modal)](https://www.w3.org/WAI/ARIA/apg/patterns/dialog/) | Dialog role, labelled by header. Overlay: exposed as modal, focus trap, background inert. Non-blocking: not modal, no focus trap. ESC to close in both modes. |
| `top` / `bottom` | Drawer / Slide-out Panel     | Overlay: [Dialog (Modal)](https://www.w3.org/WAI/ARIA/apg/patterns/dialogmodal/); non-blocking: [Dialog (Non-Modal)](https://www.w3.org/WAI/ARIA/apg/patterns/dialog/) | Same modality rules as `left` / `right`; ensure off-screen content is hidden from assistive tech when open. |
| `inline`         | Inline Form                  | [Form Landmark](https://www.w3.org/WAI/ARIA/apg/patterns/form/)         | Native `<form>` with an accessible name (exposed as a `form` landmark), no focus trap, integrated into page reading order.   |

**Implementation Guidance:**

- The container's `aria-labelledby` references `titleId`. A consumer-supplied `header` slot receives `titleId` and MUST put it on its title heading (spec §8.1, Header Region).
- The notifications region is a polite live region (`role="status"`). Errors may be rendered in a nested `role="alert"` element (spec §8.1, Notifications Region).
- Inline forms should avoid modal semantics entirely to preserve natural document flow.
- Dialog semantics may be implicit, from a native `<dialog>`, or explicit, with ARIA attributes (spec §10, Dialog Semantics).