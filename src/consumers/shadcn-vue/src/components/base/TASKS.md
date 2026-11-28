## Form Container Protocol — ShadCN Vue Implementation Tasks (Refined & Clarified)

**All tasks must follow ShadCN Vue conventions and Vue coding standards.**
**Don't use JS instead use TypeScript**
**Reference [`spec/protocol.md`](../../../../../../spec/protocol.md) and relevant appendices for every task.**
**Do not implement features or props not explicitly defined in the protocol.**
**If cn is needed then use:
```typescript
import { cn } from "@/lib/utils"
```

### Task List

- [X] **1. Define FormContainerProps interface and types**
  - Create and export TypeScript interfaces for all props, states, and events in `src/consumers/shadcn-vue/src/components/base/form-container/types/FormContainerProps.d.ts`.
  - Explicitly list all required and optional props/events from [`spec/protocol.md`](../../../../../../spec/protocol.md#core-interface). Do not add props/events not defined in the protocol unless documented as an extension.
  - Use explicit types for each prop/event, with default values as specified in protocol section 4. If a default is missing then stop and ask the user for assistance.
  - Use `withDefaults` for `<script setup>` props, ensuring static literals only.
  - Ensure all event handler signatures match protocol requirements (e.g., `onOpenChange: (open: boolean) => void`, `onSubmit: (data: Record<string, any>) => void | SubmitResult | Promise<SubmitResult>`).
  - Props and events must match ShadCN Vue conventions for naming, typing, and usage. Reference canonical ShadCN Vue component patterns.
  - Reference: Protocol §4, §6, §7, §8.1; [Appendix G](../../../../../../spec/appendices/G-slot-contracts.md), [Appendix J](../../../../../../spec/appendices/J-state-flow-diagram.md).

- [X] **2. Implement FormContainer base Vue component**
  - Place component in `src/consumers/shadcn-vue/src/components/base/form-container/FormContainer.vue`.
  - The content region must be rendered using the required `FormContainerContent` Vue component.
    - Do not expose a slot for content; always use the component directly as per protocol §8.1 and Appendix G.
  - Use `<script setup lang="ts">` and PascalCase naming.
  - Accept all props from FormContainerProps.
  - Expose required slots: header, content, footer, notifications. Type slots using `defineSlots` or explicit interface per [Appendix G](../../../../../../spec/appendices/G-slot-contracts.md). Example:
    ```ts
    defineSlots<{
      header?: () => VNode[]
      content: () => VNode[]
      footer?: () => VNode[]
      notifications?: () => VNode[]
    }>()
    ```
  - If the header slot is omitted, render:
    ```vue
    <header role="heading" :aria-level="headerAriaLevel">Form</header>
    ```
  - If the footer slot is omitted, render:
    ```vue
    <footer role="contentinfo">
      <Button type="submit">Save</Button>
      <Button type="button">Cancel</Button>
    </footer>
    ```
    - Cancel button must close the container.
    - Buttons must be ordered: primary action first, secondary action second.
  - Specify slot typing for notifications slot.
  - **Implement ARIA and keyboard accessibility as described in [Appendix H](../../../../../../spec/appendices/H-aria-mapping.md):**
    - For modal/dialog: `role="dialog"`, `aria-modal="true"`, tab trap, ESC to close, restore focus on close.
    - For inline: `role="form"`, accessible name, no focus trap.
    - Reference header slot by `aria-labelledby` on container.
    - Ensure tab order and keyboard navigation for all controls.
  - Use only ShadCN Vue primitives/components for all UI regions. Reference canonical markup from ShadCN Vue documentation for Button, Dialog, Drawer, Sheet, and Form components as appropriate.
  - Reference: Protocol §8.1, §10, [Appendix G](../../../../../../spec/appendices/G-slot-contracts.md), [Appendix H](../../../../../../spec/appendices/H-aria-mapping.md).

- [X] **3. Implement position-based container patterns**
  - Map `position` prop to explicit ShadCN Vue primitives:
    - `top` or `bottom`: use ShadCN Vue Drawer
    - `left` or `right`: use ShadCN Vue Sheet
    - `center`: use ShadCN Vue Dialog (modal)
    - `inline`: use ShadCN Vue Form
  - Validate allowed position values per protocol §3. If an invalid position is provided, throw a descriptive error and do not render the container.
  - If the mapped ShadCN Vue primitive is not present in the codebase, fallback to a semantic HTML element matching the intended ARIA role and pattern:
    - `center`: `<section role="dialog" aria-modal="true" aria-labelledby="headerId">`
    - `left`, `right`, `top`, `bottom`: `<section role="dialog" aria-labelledby="headerId">`
    - `inline`: `<form role="form" aria-labelledby="headerId">`
  - Ensure all container patterns use ShadCN Vue primitives and follow their accessibility and API conventions.
  - **Apply ARIA mapping for each position per [Appendix H](../../../../../../spec/appendices/H-aria-mapping.md), listing required attributes for fallback elements.**
  - Reference: Protocol §3, §10, [Appendix A](../../../../../../spec/appendices/A-position-reference.md), [Appendix H](../../../../../../spec/appendices/H-aria-mapping.md).

- [ ] **4. Implement responsive positioning logic**
  - Support `mobilePosition` prop.
  - Detect the 768px breakpoint using a reactive composable (e.g., `useMediaQuery('(max-width: 768px)')` from VueUse or equivalent).
    - Do not use direct window access outside lifecycle hooks. This ensures SSR compatibility and follows industry best practices for Vue and ShadCN.
  - Instantly switch container pattern when the 768px breakpoint is crossed.
    - Do not implement any transition or animation logic; switch patterns synchronously on breakpoint change.
  - Apply default mobile mappings per protocol §5 (see mapping table). If `mobilePosition` is invalid, fallback to default mapping. If both desktop and mobile positions are invalid, do not render and log an error.
  - Use ShadCN Vue primitives for mobile containers and transitions.
  - Reference: Protocol §5, [Appendix A](../../../../../../spec/appendices/A-position-reference.md).

- [ ] **5. Implement form lifecycle and state management**
  - Track `isDirty`, `isSubmitting` states per protocol §7 and [Appendix J](../../../../../../spec/appendices/J-state-flow-diagram.md).
  - Fire lifecycle events: onOpenChange, onDirtyChange, onCloseStart, onCloseComplete.
  - Debounce dirty state notifications using `debounceMs` (default 300ms, protocol §4). Example:
    ```ts
    const debouncedDirtyChange = useDebounce(onDirtyChange, debounceMs)
    ```
  - The `useFormContainer` composable must expose `isDirty` and `isSubmitting` as reactive refs.
  - Implement submission lock: disable submit/close while isSubmitting unless explicitly allowed via a prop (e.g., `allowSubmitWhileSubmitting: boolean`).
  - Reference: Protocol §7, §8, §10, [Appendix J](../../../../../../spec/appendices/J-state-flow-diagram.md).

- [ ] **6. Implement submission contract**
  - Support `onSubmit` callback and SubmitResult type per protocol §6.
  - Handle success, error, blocked, pending states as described in protocol §6 and [Appendix J](../../../../../../spec/appendices/J-state-flow-diagram.md).
  - For blocked state, keep container open and show global alert in notifications slot.
  - Use ShadCN Vue Button and notification primitives for submission feedback. Reference canonical usage from `.roo/kb/ui/button.md`.
  - If the consumer does not provide a notifications slot, no notifications region should be rendered by default.
  - Reference: Protocol §6, [Appendix G](../../../../../../spec/appendices/G-slot-contracts.md), [Appendix J](.`./../../../../../spec/appendices/J-state-flow-diagram.md).

- [ ] **7. Implement default header, content, and footer regions**
  - Render default header if slot absent (with ARIA roles, semantic `<header>`, title "Form", and aria-level prop, passed as `headerAriaLevel: number`).
  - Render content region as a `<form>` using the `FormContainerContent` Vue component (do not use a slot for content). Ensure ARIA role="region" or semantic `<main>`/`<section>`.
  - Render default footer with Save/Cancel buttons using ShadCN Vue Button primitives. Buttons must be ordered: primary action first, secondary action second. "Cancel" must close the container.
  - Support the `footerPlacement` prop, but only allow `'insideForm'` as a valid value per protocol. If `'outsideForm'` is provided, **throw a descriptive error using Vue’s error handling (e.g., `throw new Error('Footer must be inside form')`) and do not render the footer.**
  - Footer region must always be inside the `<form>` element; never outside. If not, **throw error and do not render.**
  - Ensure correct semantic HTML, ARIA labeling, and slot placement per [Appendix G](../../../../../../spec/appendices/G-slot-contracts.md). Reference canonical markup from protocol §8.1 and Appendix G.
  - Reference: Protocol §8.1, [Appendix G](../../../../../../spec/appendices/G-slot-contracts.md), [Appendix H](../../../../../../spec/appendices/H-aria-mapping.md).

- [ ] **8. Implement native form integration pattern**
  - Expose ref to underlying HTML `<form>` element for consumers using `defineExpose`.
  - Expose ref to <form> element and ensure checkValidity() and reportValidity() are callable by consumers.
  - Reference: Protocol §10, [Appendix D](../../../../../../spec/appendices/D-common-patterns.md).

- [ ] **9. Implement lazy loading and performance hints**
  - Support `lazy` prop for deferred content loading per protocol §9. Example:
    ```ts
    const showContent = computed(() => open || !lazy)
    ```
  - Respect `debounceMs` for notifications.
  - Follow lazy loading pattern as shown in protocol §9 and Appendix D; do not render content until open=true or lazy=false. 
  - Reference: Protocol §9.

- [ ] **10. Implement notifications slot and ARIA live region**
  - Ensure notifications slot supports both `role="status"` and `role="alert"` as appropriate per [Appendix G](../../../../../../spec/appendices/G-slot-contracts.md).
  - Use ARIA live regions for dynamic updates and errors per [Appendix H](../../../../../../spec/appendices/H-aria-mapping.md). Example:
    ```html
    <div role="status" aria-live="polite">...</div>
    <div role="alert" aria-live="assertive">...</div>
    ```
  - **Expose a ref to the notifications region and call `.focus()` when content updates to make notifications programmatically focusable for screen readers.**
  - Reference: Protocol §8.1, [Appendix G](../../../../../../spec/appendices/G-slot-contracts.md), [Appendix H](../../../../../../spec/appendices/H-aria-mapping.md).

- [ ] **11. Ensure accessibility and ARIA compliance**
  - Apply ARIA roles, attributes, and keyboard navigation per [Appendix H](../../../../../../spec/appendices/H-aria-mapping.md).
  - Reference header slot by `aria-labelledby` on container.
  - Manage focus per container pattern.
  - Follow ShadCN Vue accessibility guidelines for all primitives and regions.