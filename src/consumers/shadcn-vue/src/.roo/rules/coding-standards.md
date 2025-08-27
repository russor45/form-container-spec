# Coding Standards for Nuxt Shadcn Admin Template

This document defines coding standards and best practices for all code contributions. These rules supplement the technical specifications in [`.roo/rules/spec.md`](.roo/rules/spec.md:1) and are designed for enforcement by large language models and automated tooling.

## General Principles

- Write clear, maintainable, and consistent code.
- Prefer explicitness over cleverness.
- Follow project conventions for structure, naming, and formatting.

## Table Implementation Standards

- All tables must use TanStack Table's `ColumnDef<T>[]` format for column definitions.
- Each column must specify `accessorKey`, `header`, `cell`, and a unique `id`.
- Always implement custom header and cell renderers for each column, using the canonical pattern from `app/pages/tasks/index.vue`.
- Do not use simple array or object column definitions; always use the TanStack Table pattern.
- Reference `app/pages/tasks/index.vue` as the canonical example for table implementation.
- Document any table-specific logic, sorting, or filtering in the feature folder's README.

## Props and Types

- Always define prop types for Vue components using TypeScript.
- **When using TanStack Table or similar libraries, every column definition must include a unique `id` property. This is required for non-string headers and to ensure correct table behavior.**
- **Props passed to components must match the expected type exactly as defined in the component's prop types. For props typed as arrays, always pass an array, not an object or other type.**
- Do not use `any` as a type for `defineProps`. All prop types must be explicit and resolvable.
- Always type emits and slots using TypeScript.
- Use `withDefaults` for props with default values.
- **When using `<script setup>`, prop default values in `defineProps` must be static literals. Do not reference local variables, injected values, or runtime expressions.**
- Accept a `class` prop for Tailwind overrides in all UI components.
- Validate props for correct types and required status.
- Enable strict type checking by setting `strict: true` in `tsconfig.json`.
- Place type definitions within a feature's folder if they are only used by that feature (e.g., app/pages/carriers/types/).
  - When importing these types, always use the explicit relative or alias path to the feature folder (e.g., import type { Carrier } from '~/app/pages/carriers/types/carrier.d.ts').
  - Nuxt.js does not auto-discover feature-specific type files; manual import paths are required.
- Place type definitions in shared/types/ at the workspace root if they are used by multiple features.

## Prop Delegation

- Delegate all non-class props to base or primitive components unless there is a documented reason not to. Any exceptions must be documented in the component's folder.

## Component Naming

- Use PascalCase for all folders, files, and component names.
- Component names in code must match their file and folder names for auto-import compatibility.
- All ShadCN Vue UI components in `/app/components/ui` must use the `Ui` prefix (e.g., `UiButton.vue`).

## SSR/CSR Compatibility

- Ensure all components are compatible with both SSR and CSR. Avoid direct access to browser globals outside onMounted/onServerPrefetch.
- When using browser globals (e.g., window, document), always access them inside lifecycle hooks such as `onMounted` or `onServerPrefetch` to avoid SSR errors.
- Document any SSR/CSR edge cases or workarounds in the component's README if applicable.

## Error Handling

- Handle errors gracefully and avoid leaving console.log/debug statements in committed code.

## Accessibility

- Add relevant ARIA attributes to interactive elements.
- Ensure keyboard navigation for all controls.
- Use semantic HTML elements where possible.

## Tailwind CSS

- Use Tailwind utility classes for layout and styling.
- Merge classes using the `cn` utility.
- Avoid redundant or conflicting Tailwind classes.
- Order classes logically: layout, spacing, color, typography.
- Only use features and syntax supported by the current Tailwind CSS version (v4). Update utility usage when upgrading Tailwind.

## **Components**

When defining a new Vue component:

- Place each component in its own folder.
- Each component folder must include an `index.ts` exporting the main component and any related utilities.
- All ShadCN Vue UI components in `/app/components/ui` must use the `Ui` prefix (e.g., `UiButton.vue`).
- Ensure class handling is flexible, composable, and compatible with Tailwind CSS. Always merge default Tailwind classes with consumer-provided `class` prop using the `cn()` utility. Support semantic variants via a `variant` prop. Avoid inline styles and hardcoded values.

### 🔧 **Implementation Pattern**

```ts
import { cn } from '@/lib/utils'

export const ComponentName = defineComponent({
  props: {
    class: String,
    variant: {
      type: String,
      default: 'default',
    },
  },
  setup(props, { slots }) {
    const baseClasses = 'inline-flex items-center rounded-md text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2'

    const variantClasses = {
      default: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
      success: 'bg-green-100 text-green-800 border border-green-400',
      warning: 'bg-yellow-100 text-yellow-800 border border-yellow-400',
      // Extend as needed
    }

    return () => (
      <div class={cn(baseClasses, variantClasses[props.variant], props.class)}>
        {slots.default?.()}
      </div>
    )
  }
})
```

### 📦 **Consumer Usage Example**

```vue
<ComponentName variant="success" class="px-3 py-1" />
```

### 🧠 **Best Practices**

- ✅ Use Tailwind utility classes for all default styling
- ✅ Expose `class` prop for consumer overrides
- ✅ Use `variant` prop for semantic styling
- ✅ Use `cn()` to merge classes safely
- 🚫 Avoid inline styles (`style="..."`)
- 🚫 Avoid hardcoded CSS values

### 📚 **Schema Reference**

| Prop      | Type   | Description                                         |
| --------- | ------ | --------------------------------------------------- |
| `class`   | String | Tailwind-compatible class override                  |
| `variant` | String | Semantic style variant (`default`, `success`, etc.) |

## Templates

### Template Structure

- Ensure proper nesting of HTML elements to maintain valid and accessible markup.
- Avoid redundant or unused elements in the template.
- Use semantic HTML elements wherever possible (e.g., `<header>`, `<main>`, `<footer>`).
- Limit the number of attributes per line to improve readability (e.g., 3 attributes per line).
- When using v-if, v-else-if, and v-else in Vue templates, always chain them on a single parent/root element.
- Do not split conditional blocks across multiple root elements; wrap them in a single container to ensure valid markup.

### Template Validation

- Use `eslint-plugin-vue` to validate template structure and enforce best practices.
- Enforce rules such as:
  - `vue/no-unused-components`: Prevent unused components in templates.
  - `vue/no-multiple-template-root`: Ensure templates have a single root element.
  - `vue/valid-template-root`: Validate the root element of templates.
  - `vue/html-indent`: Enforce consistent indentation in templates.

### Template Readability

- Use consistent indentation (e.g., 2 spaces) for all template elements.
- Break long lines into multiple lines for better readability.
- Group related elements logically (e.g., group `<div>`s with similar purposes).

### Template Performance

- Avoid inline JavaScript expressions in templates; use computed properties or methods instead.
- Use `v-if` and `v-for` judiciously to prevent unnecessary rendering.
- Prefer `v-show` over `v-if` for toggling visibility when elements are frequently shown/hidden.

### Template Accessibility

- Add ARIA attributes to interactive elements where necessary.
- Ensure all interactive elements are keyboard-navigable.
- Use descriptive labels for form elements and buttons.

### Utility Functions in Templates

- When using utility functions (e.g., `cn`) in template bindings, always expose them to the template scope via computed properties or variables defined in `<script setup>`.
- Do not call imported functions directly in template expressions; always use a computed property or variable instead.
- Example:

  ```vue
  <script setup>
  import { cn } from '@/utils'

  const buttonClass = computed(() => cn('btn', { 'btn-primary': isPrimary }))
  </script>

  <template>
    <button :class="buttonClass">Click me</button>
  </template>
  ```

## Nuxt.js 3 Patterns

- Use Nuxt composables (`useAsyncData`, `useFetch`, etc.) for data fetching and state management.
- Prefer auto-imported Nuxt modules and composables when available.
- Structure code to leverage Nuxt's file-based routing and module conventions.

## ShadCN Vue Component Patterns

- Strictly follow ShadCN component patterns for prop delegation, slot usage, and accessibility.
- Update components promptly when ShadCN releases breaking changes or new patterns.
- Ensure all UI components use the `Ui` prefix and are placed in their own folders.
- Always use ShadCN Vue components (e.g., UiButton, UiForm etc.) for all interactive controls. Do not use native HTML elements for these unless a documented exception is provided. This applies to all placeholder, temporary, and final UI code.

## Linting and Formatting

- No unused variables or imports (`@typescript-eslint/no-unused-vars`).
- Use consistent formatting as defined in [`.prettierrc`](.prettierrc:1).
- Limit attributes per line in Vue templates to 3 (`vue/max-attributes-per-line`).
- Ignore linting for files in `app/components/ui/` and its subfolders as per [`eslint.config.mjs`](eslint.config.mjs:1).
  - The reason for this is that these are ShadCN components, which are already linted and formatted according to their own standards.
- Fix all lint errors before committing code.
  - Use `eslint --fix` to automatically fix linting issues where possible.

## Component Structure

- Use `<script setup lang="ts">` for all Vue components.
- Use PascalCase for filenames and component names.
- Place each component in its own folder when possible.
- Export utilities via a central index file.

## Comments

- Do not comment obvious code. Comments should add value and clarity, not restate what the code does.
- Use comments to explain non-obvious logic i.e. Why and not What.
- Remove commented-out code before committing.
- Use JSDoc-style comments for public APIs and complex functions.

## Slot Usage

- Type slots using TypeScript in `<script setup lang="ts">` via `defineSlots` or explicit interface.
- Prefer named slots for clarity in complex components.

## Best Practices

- Prefer composition API and composables for shared logic.
- Delegate non-class props to base components.
- Use computed properties for prop delegation when needed.
- Ensure peer-disabled states with Tailwind classes.
- Document and manage peer dependencies for shared components. Specify required peer dependencies in the component README or documentation.

## Commit Quality

- Only commit code that passes lint and formatting checks.

## Dependency and Type Verification

- Before committing, verify that all required dependencies are installed and available in the project.
- Ensure all TypeScript type declarations for dependencies (e.g., `vue`) are present and correctly configured.
- Run both ESLint and TypeScript checks before every commit to catch syntax, lint, and type errors.
- Do not commit code if any missing module, type declaration, or parsing error is detected.

- **Import Path Extensions:**  
  Always use `.js` extensions for local imports in Vue/Nuxt/Vite projects, even when importing from TypeScript source files.  
  Do not use `.ts` extensions in import paths unless `allowImportingTsExtensions` is enabled in `tsconfig.json` (not recommended).  
  This ensures compatibility with TypeScript, Vite, and Nuxt module resolution.

  Rewrite for clarity and intent:

**Vue Component Section Order:**  
All `.vue` files must follow this order:

1. `<template>`
2. `<script setup>` (or `<script>`)
3. `<style>`

If a component does not follow this order then you must re-order the sections to comply prior to making any coding changes.

**Exception:**  
Do not re-order or modify section order for any ShadCN Vue component located in the `/components/ui` folder.  
Other exceptions must be explicitly documented in the component or requested by the user.
