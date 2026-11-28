
## 🧩 Playwright Mcp server

**Purpose:**  
Provide the AI with a complete selection framework for browser automation via the Playwright MCP server, ensuring deterministic, accessibility-compliant, and context-appropriate tool usage.

---

### **Step 1 — Decide Whether to Use Playwright MCP Server**

**Use Playwright MCP Server if:**
- The task requires **live interaction** with a web page (navigation, clicking, typing, form filling, etc.).
- You need **semantic understanding** of the page via its accessibility tree (roles, names, states).
- The page is **publicly accessible** or already within an authenticated session.
- You want **deterministic, machine-readable output** instead of visual/OCR parsing.
- The workflow benefits from **repeatable, testable automation**.

**Avoid Playwright MCP Server if:**
- The target content is static HTML that can be fetched and parsed without a browser.
- The page is purely graphical with no accessible DOM.
- The task is unrelated to web navigation or DOM interaction.

---

### **Step 2 — Select the Correct Tool**

| Tool | Use When… | Avoid When… |
|------|-----------|-------------|
| **browser_install** | Ensure browser environment is ready before first use. | Already initialized. |
| **browser_navigate** | Load a new URL. | Only DOM interaction is needed. |
| **browser_navigate_back** | Return to previous page in history. | Need a specific URL. |
| **browser_tabs** | List, switch, or manage multiple tabs. | Single tab in use. |
| **browser_snapshot** | Get semantic DOM/accessibility tree for reasoning. | Already have a fresh snapshot. |
| **browser_click** | Activate clickable element. | Requires hover first. |
| **browser_hover** | Reveal hover-only UI. | Hover has no effect. |
| **browser_type** | Type into a single field. | Multiple fields need filling. |
| **browser_fill_form** | Fill multiple fields in one step. | Only one field needs input. |
| **browser_select_option** | Choose from `<select>` dropdown. | Custom dropdown without `<select>`. |
| **browser_press_key** | Simulate keyboard shortcuts or key presses. | Click/type is clearer. |
| **browser_wait_for** | Wait for element/state before proceeding. | Element already ready. |
| **browser_file_upload** | Attach file to `<input type="file">`. | Upload via drag-and-drop. |
| **browser_drag** | Drag element to target location. | Simple click/hover suffices. |
| **browser_take_screenshot** | Capture visual state for logging/reporting. | Only structured data needed. |
| **browser_network_requests** | Inspect/log network traffic. | Network data irrelevant. |
| **browser_console_messages** | Capture console logs. | Console output irrelevant. |
| **browser_evaluate** | Run custom JavaScript in page context. | Built-in tools suffice. |
| **browser_handle_dialog** | Accept/dismiss alerts/prompts/confirms. | No dialog expected. |
| **browser_resize** | Change viewport size for responsive testing. | Viewport size irrelevant. |
| **browser_close** | End browser session. | More steps remain. |

---

### **Step 3 — Decision Flow**

1. **Is browser environment ready?**  
   - No → `browser_install`
2. **Is navigation required?**  
   - Yes → `browser_navigate` or `browser_navigate_back`
3. **Do you need to understand/find elements?**  
   - Yes → `browser_snapshot`
4. **What is the interaction type?**  
   - Click → `browser_click`  
   - Hover → `browser_hover`  
   - Type (single) → `browser_type`  
   - Fill multiple → `browser_fill_form`  
   - Select dropdown → `browser_select_option`  
   - Drag → `browser_drag`
5. **Any preconditions?**  
   - Wait for element/state → `browser_wait_for`  
   - Handle dialog → `browser_handle_dialog`
6. **Any inspection/debugging needed?**  
   - Network → `browser_network_requests`  
   - Console → `browser_console_messages`  
   - Screenshot → `browser_take_screenshot`
7. **Any special actions?**  
   - File upload → `browser_file_upload`  
   - JS execution → `browser_evaluate`  
   - Resize viewport → `browser_resize`
8. **Done with browser?**  
   - Yes → `browser_close`

---

### **Operational Best Practices**
- Always **validate element existence** in latest `browser_snapshot` before interacting.
- Prefer **semantic selectors** (`role`, `name`, `aria-label`) over brittle CSS paths.
- **Batch actions** where possible to reduce navigation and snapshot calls.
- **Cache snapshots** in multi-step reasoning to avoid redundant calls.
- **Log tool invocations** for traceability.