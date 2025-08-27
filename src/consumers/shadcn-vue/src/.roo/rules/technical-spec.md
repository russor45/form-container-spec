# Technical Specifications for Nuxt Shadcn Project

This document outlines the technical specifications for the Nuxt Shadcn Project, focusing on the integration of Tailwind CSS and other essential components.

## File Structure

The project follows a structured file organization to maintain clarity and ease of navigation. Below is the directory structure, with all major directories described:

```text
root
├── app
│   ├── assets
│   │   ├── css
│   │   └── images
│   ├── components
│   │   ├── app
│   │   ├── base
│   │   └── ui
│   ├── composables
│   ├── layouts
│   ├── middleware
│   ├── pages
│   └── utils
├── lib
├── modules
├── plugins
├── public
│   └── avatars
├── scripts
├── server
│   └── api
├── shared
│   └── types
├── stores
```

### Directory Descriptions

- `app/assets/images/`: Image assets used in the application.
- `app/assets/css/`: CSS files, including Tailwind and custom styles.
- `app/components/`: Reusable Vue primitive and base components using Tailwind CSS.

  > **Important:**  
  > The `app/components` folder is strictly for shared primitive and base components.  
  > **Do not add page-specific components here.**  
  > Page-specific components must be placed inside their respective page's `components` folder (e.g., `app/pages/account/components/`).  
  > Only shared primitives (`base`, `ui`, `app`) are allowed in `app/components`.

  - `app/components/app/`: Application-specific reusable components (e.g., Color Mode, Divider, Empty, Spinner).
  - `app/components/base/[component]/`: Foundational composite components not tied to a single feature or UI pattern.
  - `app/components/ui/[component]/`: ShadCN Vue UI components styled with Tailwind CSS. **All components in this folder must use the `Ui` prefix (e.g., `UiButton.vue`).**

- `app/composables/`: Reusable Vue composables for shared logic.
- `app/layouts/`: Layout structure for consistent styling across pages.
- `app/middleware/`: Nuxt middleware for route and request handling.
- `app/pages/`: Main application pages.
- `app/utils/`: Utility functions and helpers.
- `lib/`: Shared libraries and utilities.
- `modules/`: Nuxt modules.
- `plugins/`: Nuxt plugins.
- `public/`: Static assets.
  - `public/avatars/`: Avatar images.
- `scripts/`: Project scripts.
- `server/`: Server-side logic and APIs.
  - `server/api/`: API endpoints.
- `shared/types/`: TypeScript types and interfaces.
- `stores/`: Pinia stores for state management.

## Tailwind CSS Integration

Tailwind CSS is integrated for utility-first styling. Key files:

- `app/assets/css/tailwind.css`: Imports Tailwind base, components, and utilities. Includes custom styles.
- `app/assets/css/nature.css`: Additional custom styles to complement Tailwind.

## Base Components

You have available the following base components in `app/components/base/` for shared composite UI patterns:

**Important**:
Whenever you analyze, verify, reference, or implement a base component, you **must**:

- Use the `read_file` tool to retrieve the contents of the documentation file referenced by # before analyzing, verifying, referencing, or implementing any base component.
- Mention the documentation file path.
- Summarize how you applied the documentation to your analysis.
- If you did not read the documentation, explain why and ask the user for help, then stop.
- Do not read documentation for unrelated components or files

```text
app/components/base
├───activity-feed              # .roo/kb/base/activity-feed.md
├───confirm-dialog             # .roo/kb/base/confirm-dialog.md
│   ├───delete-confirm-dialog  # .roo/kb/base/delete-confirm-dialog.md
├───data-table                 # .roo/kb/base/data-table.md
├───date-picker                # .roo/kb/base/date-picker.md
├───filter-bar                 # .roo/kb/base/filter-bar.md
├───image                      # .roo/kb/base/image.md
├───indicator                  # .roo/kb/base/indicator.md
├───input-mask                 # .roo/kb/base/input-mask.md
├───jumbotron                  # .roo/kb/base/jumbotron.md
├───notification-center        # .roo/kb/base/notification-center.md
├───phone-input                # .roo/kb/base/phone-input.md
├───pricing-table              # .roo/kb/base/pricing-table.md
└───search-bar                 # .roo/kb/base/search-bar.md
```

### Image Component Usage

- Always use the `BaseImage` component for displaying images in Vue templates.
- `BaseImage` is a wrapper over `NuxtImg` and provides consistent project-wide image handling.
- Do not use `NuxtImg` directly in templates; use `BaseImage` instead.

## Dependencies

Essential dependencies (all must be present and correctly configured):

- **Nuxt.js 3**: Core framework.
- **Tailwind CSS**: Utility-first CSS, including `tailwindcss-animate`.
- **Vue.js**: UI framework.
- **@nuxtjs/tailwindcss**: Nuxt module for Tailwind integration.
- **shadcn-nuxt**: ShadCN UI components with Tailwind CSS.
- **reka-ui**: Props/emits management for Vue.
- **vaul-vue**: Accessible UI components (drawers, modals).
- **vee-validate**: Form validation (with `zod`).
- **@vueuse/core**: Vue composition utilities.
- **pinia**: State management.
- **vue-router**: Routing.
- **date-fns**: Date utilities.
- **lucide-vue-next**: Icon components.
- **tailwind-merge**: Tailwind class merging.
- **class-variance-authority**: Class variants management.
- **nuxt-auth-utils**: Authentication utilities.
- **nuxt-image**: Optimized image handling.

---

### Sooner Toast

- Use the Sooner component directly for toast notifications.
  - Example: `import { toast } from 'vue-sonner'`
- Refer to the official Sooner documentation for updated usage patterns.

---

## Component Conventions

Conventions apply to **all** Vue components in `/app/components`:

---

### Imports

- Remove unused imports. All imports must be used in the file.
- Group imports by type: external libraries, internal modules, styles.
- Use absolute imports for project modules when supported.
- Only components in app/components/base and app/components/ui are auto-imported by Nuxt.js for use in Vue Single File Component (SFC) templates and <script setup> blocks.
- **Exception**: If you need to use these components outside of SFC templates or <script setup>—for example, in plugins, composables, server-side code, or when registering components dynamically (using app.component() or similar)—you must import them manually using an explicit import statement.
- Auto-import does not apply to standard <script> blocks, non-SFC files, or any context not recognized by Nuxt's auto-import system.
  **Do not** add explicit import statements for components in these directories; always use them directly in templates.
- **For components inside a page's own `components` folder (e.g., `app/pages/account/components` or `app/pages/dashboard/components`), always use a relative import path from the page file (e.g., `./components/ComponentName.vue`). These components are not auto-imported and Nuxt aliases do not resolve them. All page-level components in `app/pages/[section]/components/` must be manually imported using relative paths.**

### Naming

- Use PascalCase for folders, files, and component names.
- Component names in code must match their file and folder names for auto-import compatibility.
- **All ShadCN Vue UI components in `/app/components/ui` must use the `Ui` prefix (e.g., `UiButton.vue`).**
- **All base components in `/app/components/base` must use the `Base` prefix (e.g., `BaseImage.vue`).**

### Typing

- All props, emits, and slots must be explicitly typed with TypeScript.
- Do not use `any` for props.
- Use `<script setup lang="ts">` for all Vue components.
- Use `withDefaults` for static literal prop default values.

### Reactivity

- Never mutate props directly. Use computed properties or local state for derived/mutable values.

### Prop Delegation

- Delegate all non-class props to base or primitive components unless documented otherwise.
- Accept a `class` prop for Tailwind overrides in all UI components.

### Index Files

- Each component folder should include an `index.ts` exporting the main component and any related utilities.

### Versioning

- Pin versions of core dependencies in package.json and update coding standards when upgrading major versions.

### SSR/CSR Compatibility

- Ensure compatibility with both SSR and CSR. Avoid direct access to browser globals outside `onMounted`/`onServerPrefetch`.
- When using browser globals (e.g., window, document), always access them inside lifecycle hooks such as `onMounted` or `onServerPrefetch` to avoid SSR errors.
- Document any SSR/CSR edge cases or workarounds in the component's README if applicable.

### Error Handling

- Handle errors gracefully. Do not leave `console.log` or debug statements in committed code.

### Accessibility

- Add relevant ARIA attributes to interactive elements.
- Ensure keyboard navigation for all controls.
- Use semantic HTML elements where possible.
- Example checklist:
  - All buttons and form controls have accessible labels.
  - Interactive elements are reachable via keyboard.
  - ARIA roles and attributes are used where appropriate.

### Slot Typing

- Type all slots for all components (base, UI, page-level) using TypeScript in `<script setup lang="ts">` via `defineSlots` or explicit interface.

### Utility Functions

- When using utility functions (e.g., `cn`), expose them to the template scope via computed properties or variables in `<script setup>`.
- Do not call imported functions directly in template expressions.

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

### Auto-Importing

- All components in `/app/components/base` and `/app/components/ui` are auto-imported by Nuxt. Do **not** add explicit import statements for these components; use them directly in templates.
- Other subfolders (e.g., `app`, `card`, `dashboard`, `mail`, `music`) require manual import if used outside their own folder.

### Nuxt.js 3 Patterns

- Use Nuxt composables (`useAsyncData`, `useFetch`, etc.) for data fetching and state management.
- Prefer auto-imported Nuxt modules and composables when available.
- Structure code to leverage Nuxt's file-based routing and module conventions.

### ShadCN Vue Component Patterns

- Strictly follow ShadCN component patterns for prop delegation, slot usage, and accessibility.
- Update components promptly when ShadCN releases breaking changes or new patterns.
- Ensure all UI components use the `Ui` prefix and are placed in their own folders.

### Linting and Formatting

- No unused variables or imports (`@typescript-eslint/no-unused-vars`).
- Use consistent formatting as defined in `.prettierrc`.
- Limit attributes per line in Vue templates to 3 (`vue/max-attributes-per-line`).
- Ignore linting for files in `app/components/ui/` and its subfolders as per `eslint.config.mjs`.
  - The reason for this is that these are ShadCN components, which are already linted and formatted according to their own standards.
- Fix all lint errors before committing (`eslint --fix`).

### Component Structure

- Use `<script setup lang="ts">` for all Vue components.
- Use PascalCase for filenames and component names.
- Export utilities via a central index file.

### Comments

- Do not comment obvious code. Comments should add value and clarity, not restate what the code does.
- Use comments to explain non-obvious logic (why, not what).
- Remove commented-out code before committing.
- Use JSDoc-style comments for public APIs and complex functions.

### Slot Usage

- Type slots using TypeScript when possible.
- Prefer named slots for clarity in complex components.

### Best Practices

- Prefer composition API and composables for shared logic.
- Delegate non-class props to base components.
- Use computed properties for prop delegation when needed.
- Ensure peer-disabled states with Tailwind classes.

### Commit Quality

- Only commit code that passes lint and formatting checks.

### Dependency and Type Verification

- Before committing, verify all required dependencies are installed and available.
- Ensure all TypeScript type declarations for dependencies (e.g., `vue`) are present and correctly configured.
- Run both ESLint and TypeScript checks before every commit.
- Do not commit code if any missing module, type declaration, or parsing error is detected.

### SSR/CSR Testing

- Test components in both SSR and CSR contexts using Nuxt's built-in testing utilities or manual verification.

### Accessibility Testing

- Use tools like axe-core or Lighthouse to verify accessibility compliance.

## Pages

### UI Component List Requirement for Page Generation

- **Before generating any new page, a UI component list must be provided.**

  - If the user prompt does not supply a component list, the AI must generate one first using industry standards and best practices for the page type.
  - Use the ShadCN Vue Model Context Protocol (MCP) Server tool to assist with identifying necessary components for the page.
  - Note: MCP components do not include the `Ui` prefix; add the `Ui` prefix to all ui component names for compatibility with project standards.
  - Take into consideration the overall layout and structure of the page when generating the component list.
  - You have access to utilize base components from `app/components/base` which you should leverage, where appropriate, in the list.
  - Only after the component list is finalized may page generation begin.

- **URL Mapping**: Each new page or section must have its intended URL explicitly specified in the user prompt or requirements.

  - Do not infer the URL from the folder or file name. For example, /account/profile maps to app/pages/account/profile.vue only if /account/profile is the confirmed URL.
  - The Section index page file (e.g., /tasks) uses index.vue inside its folder: app/pages/tasks/index.vue only if /tasks is the confirmed URL.
  - If the URL is not provided, pause and request explicit confirmation before proceeding with folder or file creation

- **Example Folder Structure**:
  ```
  app/pages/
    ├── account/
    │   ├── index.vue    # URL: /account
    │   ├── profile.vue  # URL: /account/profile
    │   ├── components/
    │   └── layouts/
    ├── tasks/
    │   └── index.vue    # URL: /tasks
    └── dashboard/
        ├── index.vue    # URL: /dashboard
        └── components/
  ```
- **Folder URL Requirement**: Any new folder under `app/pages/` must have a corresponding URL provided by the user prompt. If a URL is not specified by the user prompt for the new Page, stop and ask the user for the URL before proceeding.
- **Navigation Menu Addition Requirement**: When creating a new page, the user prompt must specify if the page should be added to the left navigation menu. If not specified, stop and ask the user before proceeding.
- **Icon Selection Requirement**: For each new navigation item, the user prompt should specify the desired Lucide icon. If not provided, propose 2–3 suitable Lucide icons (using the lookup process in `@/.roo/lucide-icons`) and confirm the selection with the user before finalizing.
- **Page Structure**:
  - If a page requires reusable or complex elements, add a `components/` folder inside that page’s directory (e.g., `app/pages/account/components/`). Only use this for elements unique to the page or section.
  - If a page needs a custom layout (distinct from global layouts), add a `layouts/` folder inside the page’s directory (e.g., `app/pages/account/layouts/`). Use this for layouts that are only relevant to that section.
- **When to Create Components**:
  - Create a page-level component when:
    - The logic or markup is reused within the page/section.
    - The template becomes too large or complex (generally >100 lines or multiple responsibilities).
    - You need to isolate concerns (e.g., forms, tables, dialogs, widgets).
    - The element is not shared across the app (otherwise, use `app/components`).
- **When to Create Layouts**:
  - Create a page-level layout when:
    - The section/page needs a unique structure (sidebar, header, etc.) not covered by global layouts.
    - Multiple pages in a section share a common structure.
    - Avoid duplicating layout code across multiple pages.
- **Manual Imports**:
  - Components in a page’s `components/` folder are **not auto-imported** by Nuxt. Always import them manually using a relative path (e.g., `import MyWidget from './components/MyWidget.vue'`).
- **Naming**:
  - Use PascalCase for all folders, files, and component names.
  - **Section index page files** must be named index.vue (e.g., /tasks/index.vue for /tasks).
  - **Other page files** must match their route name (e.g., profile.vue for /account/profile).
- **Best Practices**:
  - Keep page templates focused; delegate logic and markup to components.
  - Avoid deeply nested folders unless required by route structure.
  - Do not place page-specific components in `app/components`.
  - Use Nuxt’s file-based routing conventions for all pages.
- **Other Considerations**:
  - Use Nuxt middleware for route guards in `app/middleware/` if needed.
  - Use composables from `app/composables/` for shared logic across pages.
  - Ensure accessibility and performance for all page-level components.

## Icons

- When icons are needed only use lucide icons.
- When using lucide icons, refer to the documentation in the `@/.roo/lucide-icons` folder for instructions on how to search for available icon names.

## Definition of Done

- All tasks are complete and meet the acceptance criteria.
- Code is free of linting errors and follows the project's coding standards.
- Accessibility requirements are met.

## Platform

- Use powershell commands when running any scripts/commands (example use case: move or rename a file).

### Left Navigation Menu (Sidebar)

- The left navigation menu is implemented using `UiSidebarMenu` and related components in [`app/components/ui/sidebar/`](app/components/ui/sidebar/SidebarMenu.vue:1).
- **Component Structure**: All sidebar components use `<script setup lang="ts">`, TypeScript for props, and Tailwind CSS for styling.
- **Class Handling**: Accepts a `class` prop for Tailwind overrides, merged via `cn()` utility.
- **Template**: Uses semantic HTML (`<ul>`, `<li>`) with data attributes for menu identification.
- **Slot Usage**: Menu items, titles, and submenus are rendered via slot content, not via a `title` prop.
- **Titles**: Titles for menu items and submenus must be passed as slot content inside [`SidebarMenuItem.vue`](app/components/ui/sidebar/SidebarMenuItem.vue:1) and [`SidebarMenuSubItem.vue`](app/components/ui/sidebar/SidebarMenuSubItem.vue:1).
- **Submenus**: Submenus are composed by nesting [`SidebarMenuSub.vue`](app/components/ui/sidebar/SidebarMenuSub.vue:1) inside [`SidebarMenuItem.vue`](app/components/ui/sidebar/SidebarMenuItem.vue:1).
- **Tooltip Support**: Tooltips for menu buttons are handled via the `tooltip` prop in [`SidebarMenuButton.vue`](app/components/ui/sidebar/SidebarMenuButton.vue:1).
- **How to Change the Menu**:

  - The menu structure is defined by the template composition of SidebarMenu, SidebarMenuItem, SidebarMenuSub, and SidebarMenuSubItem.
  - To add, remove, or reorder menu items or submenus, edit the slot content and nesting in the template where SidebarMenu is used (typically in a layout or page component).
  - Example: To add a new submenu, nest SidebarMenuSub inside SidebarMenuItem and provide slot content for each SidebarMenuSubItem.

- **Menu Structure Example**:

```vue
<!-- Example usage of UiSidebarMenu with titles and submenus as slot content -->
<UiSidebarMenu>
  <UiSidebarMenuItem>
    Dashboard
  </UiSidebarMenuItem>
  <UiSidebarMenuItem>
    Users
    <UiSidebarMenuSub>
      <UiSidebarMenuSubItem>
        List
      </UiSidebarMenuSubItem>
      <UiSidebarMenuSubItem>
        Roles
      </UiSidebarMenuSubItem>
    </UiSidebarMenuSub>
  </UiSidebarMenuItem>
  <UiSidebarMenuItem>
    Settings
  </UiSidebarMenuItem>
</UiSidebarMenu>
```

