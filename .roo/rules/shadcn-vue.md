roo# ShadCN Vue UI Rules

## Available UI Components

You have available the following primitive ShadCN Vue components in `src/reference-implementations/shadcn-vue/src/components/ui`:

**Important**:
Whenever you analyze, verify, reference, or implement a base component, you **must**:

- Use the `read_file` tool to retrieve the contents of the documentation file referenced by # before analyzing, verifying, referencing, or implementing any base component.
- Mention the documentation file path.
- Summarize how you applied the documentation to your analysis.
- If you did not read the documentation, explain why and ask the user for help, then stop.
- Do not read documentation for unrelated components or files

```text
ui
├───accordion        # .roo/kb/ui/accordion.md
├───alert            # .roo/kb/ui/alert.md
├───alert-dialog     # .roo/kb/ui/alert-dialog.md
├───aspect-ratio     # .roo/kb/ui/aspect-ratio.md
├───auto-form        # .roo/kb/ui/auto-form.md
├───avatar           # .roo/kb/ui/avatar.md
├───badge            # .roo/kb/ui/badge.md
├───breadcrumb       # .roo/kb/ui/breadcrumb.md
├───button           # .roo/kb/ui/button.md
├───calendar         # .roo/kb/ui/calendar.md
├───card             # .roo/kb/ui/card.md
├───carousel         # .roo/kb/ui/carousel.md
├───chart            # .roo/kb/ui/chart.md
├───chart-area       # .roo/kb/ui/chart-area.md
├───chart-bar        # .roo/kb/ui/chart-bar.md
├───chart-donut      # .roo/kb/ui/chart-donut.md
├───chart-line       # .roo/kb/ui/chart-line.md
├───checkbox         # .roo/kb/ui/checkbox.md
├───collapsible      # .roo/kb/ui/collapsible.md
├───combobox         # .roo/kb/ui/combobox.md
├───command          # .roo/kb/ui/command.md
├───context-menu     # .roo/kb/ui/context-menu.md
├───dialog           # .roo/kb/ui/dialog.md
├───drawer           # .roo/kb/ui/drawer.md
├───dropdown-menu    # .roo/kb/ui/dropdown-menu.md
├───editor           # .roo/kb/ui/editor.md
├───form             # .roo/kb/ui/form.md
├───hidden-input     # .roo/kb/ui/hidden-input.md
├───hover-card       # .roo/kb/ui/hover-card.md
├───input            # .roo/kb/ui/input.md
├───label            # .roo/kb/ui/label.md
├───menubar          # .roo/kb/ui/menubar.md
├───navigation-menu  # .roo/kb/ui/navigation-menu.md
├───number-field     # .roo/kb/ui/number-field.md
├───pagination       # .roo/kb/ui/pagination.md
├───pin-input        # .roo/kb/ui/pin-input.md
├───popover          # .roo/kb/ui/popover.md
├───progress         # .roo/kb/ui/progress.md
├───radio-group      # .roo/kb/ui/radio-group.md
├───range-calendar   # .roo/kb/ui/range-calendar.md
├───resizable        # .roo/kb/ui/resizable.md
├───scroll-area      # .roo/kb/ui/scroll-area.md
├───select           # .roo/kb/ui/select.md
├───separator        # .roo/kb/ui/separator.md
├───sheet            # .roo/kb/ui/sheet.md
├───sidebar          # .roo/kb/ui/sidebar.md
├───skeleton         # .roo/kb/ui/skeleton.md
├───slider           # .roo/kb/ui/slider.md
├───sonner           # .roo/kb/ui/sonner.md
├───stepper          # .roo/kb/ui/stepper.md
├───switch           # .roo/kb/ui/switch.md
├───table            # .roo/kb/ui/table.md
├───tabs             # .roo/kb/ui/tabs.md
├───tags-input       # .roo/kb/ui/tags-input.md
├───textarea         # .roo/kb/ui/textarea.md
├───timeline         # .roo/kb/ui/timeline.md
├───toggle           # .roo/kb/ui/toggle.md
├───toggle-group     # .roo/kb/ui/toggle-group.md
└───tooltip          # .roo/kb/ui/tooltip.md
```

## Rules

- Utilize ShadCN Vue components exclusively for all primitive UI code.
- ShadCN Vue components are auto imported, so you do not need to import them manually **when used in Vue templates**.
- **Exception:** If you need to reference a ShadCN Vue component in TypeScript code (for type annotations, generics, or programmatic usage outside templates), you must import it explicitly. Auto-import only applies to template usage, not TypeScript type references or direct JS/TS code.
- Leverage the ShadCN Vue MCP server to filter, select, or generate component code and to verify component quality or usage documentation.
- Adhere strictly to this workflow for every UI implementation.
- Utils are in the `src/reference-implementations/shadcn-vue/src/lib/utils.ts` file.
---

## ShadCN Vue Model Context Protocol — Tool Instructions

You have available the following core tools and features provided by the ShadCN Model Context Protocol for AI-driven development.
These tools help structure, filter, document, generate, and validate Vue components using the ShadCN Vue Model Context Protocol. Use them based on user intent and contextual cues.

> IMPORTANT: The MCP tool expects a JSON object, not a raw string.
> **Always** use JSON.stringify() on structured data before passing to MCP tools that expect a string.

### 📐 `requirement-structuring`

**Purpose:**  
Analyze the user's natural language and convert it into a structured component requirement document.

**When to Use:**  
Use when the user requests a new UI component (e.g., mentions `/ui`, or asks for a button, input, dialog, table, form, banner, card, or other Vue component even for placeholder or temporary code).

**Parameters:**

| Name      | Type     | Description                                              |
| --------- | -------- | -------------------------------------------------------- |
| `message` | `string` | Raw user input describing the component and its context. |

---

### 🔍 `components-filter`

**Purpose:**  
Filter relevant components from `shadcn/ui` and `tailwindcss` libraries.

**When to Use:**  
Use when the user mentions `/filter`.

**Parameters:**

| Name      | Type     | Description                                                          |
| --------- | -------- | -------------------------------------------------------------------- |
| `message` | `object` | Structured requirement JSON from the `requirement-structuring` tool. |

---

### 📚 `component-usage-doc`

**Purpose:**  
Retrieve usage documentation for a specific component.

**When to Use:**  
Use when the user mentions `/doc`.

**Parameters:**

| Name   | Type     | Description                                     |
| ------ | -------- | ----------------------------------------------- |
| `type` | `string` | Type of the component (e.g., UI, form, layout). |
| `name` | `string` | Lowercase name of the component.                |

---

### 🏗️ `component-builder`

**Purpose:**  
Fetch documentation snippets for filtered components and charts to prepare for code generation.

> ⚠️ This tool **only returns text snippets**. You must manually integrate the snippet into the codebase after calling this tool.

**When to Use:**  
Use after filtering components with `components-filter`.

**Parameters:**

| Name         | Type     | Description                                           |
| ------------ | -------- | ----------------------------------------------------- |
| `icon`       | `string` | Icon module associated with the component.            |
| `components` | `array`  | List of components from the `components-filter` tool. |
| `charts`     | `array`  | List of charts from the `components-filter` tool.     |

---

### ✅ `component-quality-check`

**Purpose:**  
Automatically validate Vue component quality, accessibility, performance, and compliance with best practices.

**When to Use:**  
Use when the user mentions `/check`, or when you need to validate a generated component.

**Parameters:**

| Name            | Type     | Description                                              |
| --------------- | -------- | -------------------------------------------------------- |
| `componentCode` | `string` | Code of the component from the `component-builder` tool. |
