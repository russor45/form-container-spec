# BaseFormSheet

## Props

### FormSheet.vue

- **modelValue**: `object | undefined` — Form data for editing (optional).
- **fields**: `FieldSchema[]` — Array of field definitions for schema-based forms (optional).
- **title**: `string` — Sheet title.
- **description**: `string` — Optional text shown below the title, rendered as muted and smaller than the title.
- **open**: `boolean` — Controls sheet visibility.
- **submitLabel**: `string` — Submit button label (default: "Save").
- **cancelLabel**: `string` — Cancel button label (default: "Cancel").
- **loading**: `boolean` — Show loading state on submit (optional).
- **validationSchema**: `ZodSchema | undefined` — Zod schema for validation (optional).
- **disabled**: `boolean` — Disable form inputs (optional).
- **slot**: Custom slot for advanced form layout (optional).

### FieldSchema

- **name**: `string` — Field key.
- **label**: `string` — Field label.
- **type**: `'text' | 'number' | 'select' | 'checkbox' | ...` — Field type.
- **options**: `{ label: string; value: any }[]` — For select fields (optional).
- **required**: `boolean` — Required field (optional).
- **default**: `any` — Default value (optional).
- **placeholder**: `string` — Input placeholder (optional).
- **validation**: `ZodSchema | undefined` — Field-level validation (optional).

## Events

- **submit**: Emitted with form data when submitted.
- **cancel**: Emitted when cancel is clicked or sheet is closed.
- **open**: Emitted when sheet is opened.
- **close**: Emitted when sheet is closed.

## Slots

- **default**: Custom form content (overrides schema-based rendering).

## Usage Examples

### Schema-based

```vue
<BaseFormSheet
  :open="sheetOpen"
  :fields="fields"
  :model-value="formData"
  title="Add Carrier"
  description="Fill out the carrier details below."
  submit-label="Save"
  cancel-label="Cancel"
  :validation-schema="carrierSchema"
  @submit="handleSubmit"
  @cancel="handleCancel"
/>
```

### Slot-based

```vue
<BaseFormSheet
  :open="sheetOpen"
  title="Edit Carrier"
  submit-label="Update"
  cancel-label="Cancel"
  @submit="handleSubmit"
  @cancel="handleCancel"
>
  <UiForm>
    <!-- Custom form fields here -->
  </UiForm>
</BaseFormSheet>
```

## Accessibility

- Sheet and form controls use ARIA attributes for accessibility.
- Keyboard navigation is supported for all controls.
- Labels and descriptions are linked to inputs.
- Description text is rendered below the title in muted, smaller style for accessibility.

## Validation

- Supports Zod schema for form-level and field-level validation.
- Shows error messages inline for invalid fields.
- Disables submit button when validation fails.

## Customization

- Use `fields` prop for quick schema-based forms.
- Use slot for full control over form layout and logic.
- Supports loading, disabled, and custom button labels.

## Best Practices

- Prefer schema-based configuration for simple forms.
- Use slot for complex or highly customized forms.
- Always provide validation schema for robust error handling.
- Ensure accessibility by providing labels and descriptions.
