# FormContainer Feature — SSR/CSR Compatibility & Accessibility

## SSR/CSR Compatibility

| Container Type      | SSR/CSR Handling                | Browser Globals Usage         | Lifecycle Hooks         |
|---------------------|---------------------------------|------------------------------|------------------------|
| InlineContainer     | Explicit SSR/CSR logic          | Uses `window` in `onMounted` | `onMounted`, `nextTick`|
| Drawer/Sheet/Modal  | Delegated to ShadCN primitives  | No direct browser globals    | ShadCN handles         |

- **InlineContainer** manages SSR/CSR edge cases directly. Browser globals (e.g., `window`, `document`) are only accessed inside `onMounted` or `nextTick` to avoid SSR errors.
- **DrawerContainer**, **SheetContainer**, and **ModalContainer** delegate SSR/CSR compatibility to ShadCN base components ([`.roo/kb/ui/drawer.md`](../../../../.roo/kb/ui/drawer.md:1), [`.roo/kb/ui/sheet.md`](../../../../.roo/kb/ui/sheet.md:1), [`.roo/kb/ui/dialog.md`](../../../../.roo/kb/ui/dialog.md:1)).

**Example: SSR-safe browser global usage**
```typescript
// InlineContainer.vue
onMounted(() => {
  nextTick(() => {
    // Safe to access window/document here
    document.getElementById('form-root')?.focus()
  })
})
```

## Accessibility Delegation

| Container Type      | Accessibility Delegation        | ARIA/Focus Handling          | Reference Docs         |
|---------------------|---------------------------------|------------------------------|-----------------------|
| InlineContainer     | Explicit ARIA/focus management  | Sets ARIA attributes, focus  | N/A                   |
| Drawer/Sheet/Modal  | Delegated to ShadCN primitives  | ShadCN handles ARIA/focus    | See ShadCN docs below |

- **InlineContainer** sets ARIA attributes and manages focus directly for accessibility compliance.
- **DrawerContainer**, **SheetContainer**, and **ModalContainer** rely on ShadCN primitives for ARIA, keyboard navigation, and focus management.

**Example: Explicit ARIA/focus**
```vue
<!-- InlineContainer.vue -->
<div
  role="form"
  aria-label="Inline Form"
  tabindex="0"
  @focus="handleFocus"
>
  <!-- form content -->
</div>
```

**Example: Delegated accessibility**
```vue
<!-- DrawerContainer.vue -->
<Drawer>
  <DrawerContent>
    <FormContainer />
  </DrawerContent>
</Drawer>
<!-- ShadCN Drawer handles ARIA/focus -->
```

## References

- [ShadCN Dialog Documentation](../../../../.roo/kb/ui/dialog.md:1)
- [ShadCN Drawer Documentation](../../../../.roo/kb/ui/drawer.md:1)
- [ShadCN Sheet Documentation](../../../../.roo/kb/ui/sheet.md:1)
- [ShadCN Form Documentation](../../../../.roo/kb/ui/form.md:1)

## Notes

- SSR/CSR edge cases and accessibility logic for modal, sheet, and drawer containers are maintained by ShadCN primitives. InlineContainer is the only container with explicit SSR/CSR and accessibility logic.
- For further details, see the source code in `components/blocks/form-container/components/`.
