========================
CODE SNIPPETS
========================
TITLE: Manual Configuration for Windows AI Applications
DESCRIPTION: JSON configuration for manually setting up shadcn-vue-mcp servers on Windows systems. This snippet specifies the 'cmd' command with '/c' to execute the npx command and its arguments, tailored for Windows environments.

SOURCE: https://github.com/helloggx/shadcn-vue-mcp/blob/fast-agent/README.md#_snippet_2

LANGUAGE: json
CODE:

```
{
  "mcpServers": {
    "shadcn-vue-mcp": {
      "command": "cmd",
      "args": [
        "/c",
        "npx",
        "-y",
        "@smithery/cli@latest",
        "run",
        "@HelloGGX/shadcn-vue-mcp",
        "--key",
        "parental-gayal-aplQPT"
      ]
    }
  }
}
```

---

TITLE: URL Configuration for Smithery AI Application
DESCRIPTION: JSON configuration for integrating shadcn-vue-mcp via a URL into Smithery AI applications, typically used for Copilot or similar tools. This setup points to a specific server URL with profile and API key parameters.

SOURCE: https://github.com/helloggx/shadcn-vue-mcp/blob/fast-agent/README.md#_snippet_3

LANGUAGE: json
CODE:

```
{
  "mcp": {
    "servers": {
      "shadcn-vue-mcp": {
        "url": "https://server.smithery.ai/@HelloGGX/shadcn-vue-mcp/mcp?profile=parental-gayal-aplQPT&api_key=xxxxxxx"
      }
    }
  }
}
```

---

TITLE: MCP Client Usage Examples
DESCRIPTION: Demonstrates how to use the MCP client to retrieve and utilize various prompts for shadcn/vue components, including filtering, analysis, and implementation.

SOURCE: https://github.com/helloggx/shadcn-vue-mcp/blob/fast-agent/src/core/prompts/README.md#_snippet_0

LANGUAGE: typescript
CODE:

```
const filterPrompt = await client.getPrompt("component-filter-guide", {
  uiDescription: "一个包含用户列表和搜索功能的管理界面",
  requirements: "需要支持分页和排序",
});

// 分析特定组件
const analysisPrompt = await client.getPrompt("component-analysis", {
  componentName: "data-table",
  focusArea: "props",
});

// 生成实现代码
const implementationPrompt = await client.getPrompt("component-implementation", {
  componentName: "dialog",
  useCase: "确认删除操作的模态框",
  complexity: "intermediate",
});
```

---

TITLE: MCP Tool Integration Example
DESCRIPTION: Shows how to integrate MCP prompts into a tool, specifically defining a tool to analyze components using the 'component-analysis' prompt.

SOURCE: https://github.com/helloggx/shadcn-vue-mcp/blob/fast-agent/src/core/prompts/README.md#_snippet_1

LANGUAGE: typescript
CODE:

```
server.addTool({
  name: "analyze-component",
  description: "分析组件并提供使用指导",
  parameters: z.object({
    componentName: z.string(),
  }),
  execute: async (params) => {
    // 使用component-analysis prompt的逻辑
    const analysisPrompt = `${COMPONENT_ANALYSIS_PROMPT}
    Component to analyze: ${params.componentName}
    Please provide detailed analysis based on the component documentation.`;

    return {
      content: [{ type: "text", text: analysisPrompt }],
    };
  },
});
```

---

TITLE: Configure MCP Server in mcp.json
DESCRIPTION: Example configuration for the MCP server in `mcp.json`, specifying the server URL for integration with IDEs like VSCode. This allows the IDE to connect to the AI agent for UI component generation.

SOURCE: https://github.com/helloggx/shadcn-vue-mcp/blob/fast-agent/docs/README-zh-CN.md#_snippet_0

LANGUAGE: json
CODE:

```
{
  "servers": {
    "shadcn-vue-mcp": {
      "url": "https://server.smithery.ai/@HelloGGX/shadcn-vue-mcp/mcp?api_key=xxxx&profile=linguistic-landfowl-TWeEt8"
    }
  }
}
```

---

TITLE: LearningCurveMetrics TypeScript Interface
DESCRIPTION: Defines metrics for evaluating the learning curve and onboarding experience of UI components, including documentation completeness, example usefulness, time to first successful use, clarity of mock data handling, and playground effectiveness. These are vital for developer experience.

SOURCE: https://github.com/helloggx/shadcn-vue-mcp/blob/fast-agent/docs/standards/quality-dx-acceptance-criteria.md#_snippet_3

LANGUAGE: typescript
CODE:

```
interface LearningCurveMetrics {
  documentationCompleteness: "Excellent" | "Good" | "Fair" | "Poor"; // 核心文档（API, 示例）的完整性
  exampleUsefulness: "Excellent" | "Good" | "Fair" | "Poor"; // 提供示例的相关性和实用性
  timeToFirstSuccessfulUse: number; // (minutes) 新用户首次成功使用组件的平均时间
  clarityOfMockDataHandling: "Excellent" | "Good" | "Fair" | "Poor"; // Mock数据结构及替换指引的清晰度
  playgroundEffectiveness: "Excellent" | "Good" | "Fair" | "Poor"; // 在线Playground的易用性和功能性 (如果提供)
}
```

---

TITLE: DevToolsMetrics TypeScript Interface
DESCRIPTION: Defines metrics for assessing the integration and performance of development tools with UI components, covering hot reload speed, Vue Devtools integration, clarity of error and warning messages, and the simplicity of initial setup. These contribute to developer experience.

SOURCE: https://github.com/helloggx/shadcn-vue-mcp/blob/fast-agent/docs/standards/quality-dx-acceptance-criteria.md#_snippet_2

LANGUAGE: typescript
CODE:

```
interface DevToolsMetrics {
  hotReloadSpeed: number; // (ms) 热重载的平均时间
  vueDevtoolsIntegration: "Full" | "Partial" | "None"; // Vue Devtools中组件状态和props的可见性与可操作性
  errorMessagesClarity: "Excellent" | "Good" | "Fair" | "Poor"; // 组件相关错误信息的清晰度和可操作性
  warningMessagesUsefulness: "Excellent" | "Good" | "Fair" | "Poor"; // 组件相关警告信息的有用性
  setupSimplicity: "Excellent" | "Good" | "Fair" | "Poor"; // 组件在项目中初始设置的简易程度
}
```

---

TITLE: Page Structure and Metadata
DESCRIPTION: This snippet outlines the structure of a page, including meta tags for robots and SEO, and potentially dynamic content loading. It appears to be generated code, possibly from a framework like Next.js, detailing component hierarchy and data promises.

SOURCE: https://github.com/helloggx/shadcn-vue-mcp/blob/fast-agent/src/server/previewer/404/index.html#_snippet_3

LANGUAGE: javascript
CODE:

```
self.__next_f.push([1, "f:\"$Sreact.suspense\"\n10:I[4911,[],\"AsyncMetadata\"]\n6:[\"$\",\"$f\",null,{\"fallback\":null,\"children\":[\"$\",\"$L10\",null,{\"promise\":\"$@11\"}]}]\n"])
```

LANGUAGE: javascript
CODE:

```
self.__next_f.push([1, "9:null\n"])
```

LANGUAGE: javascript
CODE:

```
self.__next_f.push([1, "d:[[\"$\",\"meta\",\"0\",{\"charSet\":\"utf-8\"}],[\"$\",\"meta\",\"1\",{\"name\":\"viewport\",\"content\":\"width=device-width, initial-scale=1\"}]]\n8:null\n"])
```

LANGUAGE: javascript
CODE:

```
self.__next_f.push([1, "11:{\"metadata\":[[\"$\",\"title\",\"0\",{\"children\":\"Vue 组件编辑器\"}],[\"$\",\"meta\",\"1\",{\"name\":\"description\",\"content\":\"Vue 组件实时编辑和预览工具\"}],[\"$\",\"meta\",\"2\",{\"name\":\"keywords\",\"content\":\"Vue,组件编辑,Sandpack,预览\"}],[\"$\",\"meta\",\"3\",{\"name\":\"robots\",\"content\":\"noindex, nofollow\"}]],\"error\":null,\"digest\":\"$undefined\"}\nb:{\"metadata\":\"$11:metadata\",\"error\":null,\"digest\":\"$undefined\"}\n"])
```

---

TITLE: Page Structure and Metadata
DESCRIPTION: This snippet outlines the structure of a page, including meta tags for robots and SEO, and potentially dynamic content loading. It appears to be generated code, possibly from a framework like Next.js, detailing component hierarchy and data promises.

SOURCE: https://github.com/helloggx/shadcn-vue-mcp/blob/fast-agent/src/server/previewer/404.html#_snippet_3

LANGUAGE: javascript
CODE:

```
self.__next_f.push([1, "f:\"$Sreact.suspense\"\n10:I[4911,[],\"AsyncMetadata\"]\n6:[\"$\",\"$f\",null,{\"fallback\":null,\"children\":[\"$\",\"$L10\",null,{\"promise\":\"$@11\"}]}]\n"])
```

LANGUAGE: javascript
CODE:

```
self.__next_f.push([1, "9:null\n"])
```

LANGUAGE: javascript
CODE:

```
self.__next_f.push([1, "d:[[\"$\",\"meta\",\"0\",{\"charSet\":\"utf-8\"}],[\"$\",\"meta\",\"1\",{\"name\":\"viewport\",\"content\":\"width=device-width, initial-scale=1\"}]]\n8:null\n"])
```

LANGUAGE: javascript
CODE:

```
self.__next_f.push([1, "11:{\"metadata\":[[\"$\",\"title\",\"0\",{\"children\":\"Vue 组件编辑器\"}],[\"$\",\"meta\",\"1\",{\"name\":\"description\",\"content\":\"Vue 组件实时编辑和预览工具\"}],[\"$\",\"meta\",\"2\",{\"name\":\"keywords\",\"content\":\"Vue,组件编辑,Sandpack,预览\"}],[\"$\",\"meta\",\"3\",{\"name\":\"robots\",\"content\":\"noindex, nofollow\"}]],\"error\":null,\"digest\":\"$undefined\"}\nb:{\"metadata\":\"$11:metadata\",\"error\":null,\"digest\":\"$undefined\"}\n"])
```

---

TITLE: Page Not Found Component
DESCRIPTION: This snippet defines the structure for a 'page not found' component, including a heading and styling. It also contains a loading indicator with Chinese text '加载中...' (Loading...).

SOURCE: https://github.com/helloggx/shadcn-vue-mcp/blob/fast-agent/src/server/previewer/404.html#_snippet_5

LANGUAGE: javascript
CODE:

```
self.__next_f.push([1, "f:\"$Sreact.suspense\"\n10:I[4911,[],\"AsyncMetadata\"]\n6:[\"$\",\"$f\",null,{\"fallback\":null,\"children\":[\"$\",\"$L10\",null,{\"promise\":\"$@11\"}]}]\n"])
```

LANGUAGE: javascript
CODE:

```
self.__next_f.push([1, "9:null\n"])
```

LANGUAGE: javascript
CODE:

```
self.__next_f.push([1, "d:[[\"$\",\"meta\",\"0\",{\"charSet\":\"utf-8\"}],[\"$\",\"meta\",\"1\",{\"name\":\"viewport\",\"content\":\"width=device-width, initial-scale=1\"}]]\n8:null\n"])
```

LANGUAGE: javascript
CODE:

```
self.__next_f.push([1, "11:{\"metadata\":[[\"$\",\"title\",\"0\",{\"children\":\"Vue 组件编辑器\"}],[\"$\",\"meta\",\"1\",{\"name\":\"description\",\"content\":\"Vue 组件实时编辑和预览工具\"}],[\"$\",\"meta\",\"2\",{\"name\":\"keywords\",\"content\":\"Vue,组件编辑,Sandpack,预览\"}],[\"$\",\"meta\",\"3\",{\"name\":\"robots\",\"content\":\"noindex, nofollow\"}]],\"error\":null,\"digest\":\"$undefined\"}\nb:{\"metadata\":\"$11:metadata\",\"error\":null,\"digest\":\"$undefined\"}\n"])
```

---

TITLE: 404 Page Styling
DESCRIPTION: Provides CSS rules for the 404 error page, including default light mode styles and media queries for dark mode. It sets text and background colors and defines a border for the error heading.

SOURCE: https://github.com/helloggx/shadcn-vue-mcp/blob/fast-agent/src/server/previewer/404.html#_snippet_1

LANGUAGE: css
CODE:

```
body{color:#000;background:#fff;margin:0}.next-error-h1{border-right:1px solid rgba(0,0,0,.3)}@media (prefers-color-scheme:dark){body{color:#fff;background:#000}.next-error-h1{border-right:1px solid rgba(255,255,255,.3)}}
```

---

TITLE: Page Not Found Component
DESCRIPTION: This snippet defines the structure for a 'page not found' component, including a heading and styling. It also contains a loading indicator with Chinese text '加载中...' (Loading...).

SOURCE: https://github.com/helloggx/shadcn-vue-mcp/blob/fast-agent/src/server/previewer/404/index.html#_snippet_5

LANGUAGE: javascript
CODE:

```
self.__next_f.push([1, "f:\"$Sreact.suspense\"\n10:I[4911,[],\"AsyncMetadata\"]\n6:[\"$\",\"$f\",null,{\"fallback\":null,\"children\":[\"$\",\"$L10\",null,{\"promise\":\"$@11\"}]}]\n"])
```

LANGUAGE: javascript
CODE:

```
self.__next_f.push([1, "9:null\n"])
```

LANGUAGE: javascript
CODE:

```
self.__next_f.push([1, "d:[[\"$\",\"meta\",\"0\",{\"charSet\":\"utf-8\"}],[\"$\",\"meta\",\"1\",{\"name\":\"viewport\",\"content\":\"width=device-width, initial-scale=1\"}]]\n8:null\n"])
```

LANGUAGE: javascript
CODE:

```
self.__next_f.push([1, "11:{\"metadata\":[[\"$\",\"title\",\"0\",{\"children\":\"Vue 组件编辑器\"}],[\"$\",\"meta\",\"1\",{\"name\":\"description\",\"content\":\"Vue 组件实时编辑和预览工具\"}],[\"$\",\"meta\",\"2\",{\"name\":\"keywords\",\"content\":\"Vue,组件编辑,Sandpack,预览\"}],[\"$\",\"meta\",\"3\",{\"name\":\"robots\",\"content\":\"noindex, nofollow\"}]],\"error\":null,\"digest\":\"$undefined\"}\nb:{\"metadata\":\"$11:metadata\",\"error\":null,\"digest\":\"$undefined\"}\n"])
```

---

TITLE: 404 Page Styling
DESCRIPTION: Provides CSS rules for the 404 error page, including default light mode styles and media queries for dark mode. It sets text and background colors and defines a border for the error heading.

SOURCE: https://github.com/helloggx/shadcn-vue-mcp/blob/fast-agent/src/server/previewer/404/index.html#_snippet_1

LANGUAGE: css
CODE:

```
body{color:#000;background:#fff;margin:0}.next-error-h1{border-right:1px solid rgba(0,0,0,.3)}@media (prefers-color-scheme:dark){body{color:#fff;background:#000}.next-error-h1{border-right:1px solid rgba(255,255,255,.3)}}
```

---

TITLE: Page Rendering Logic
DESCRIPTION: This snippet details the rendering logic for a page, including handling of 'not found' states and loading indicators. It uses a structure common in modern JavaScript frameworks, defining component hierarchy and conditional rendering.

SOURCE: https://github.com/helloggx/shadcn-vue-mcp/blob/fast-agent/src/server/previewer/404/index.html#_snippet_4

LANGUAGE: javascript
CODE:

```
self.__next_f.push([1, "f:\"$Sreact.suspense\"\n10:I[4911,[],\"AsyncMetadata\"]\n6:[\"$\",\"$f\",null,{\"fallback\":null,\"children\":[\"$\",\"$L10\",null,{\"promise\":\"$@11\"}]}]\n"])
```

LANGUAGE: javascript
CODE:

```
self.__next_f.push([1, "9:null\n"])
```

LANGUAGE: javascript
CODE:

```
self.__next_f.push([1, "d:[[\"$\",\"meta\",\"0\",{\"charSet\":\"utf-8\"}],[\"$\",\"meta\",\"1\",{\"name\":\"viewport\",\"content\":\"width=device-width, initial-scale=1\"}]]\n8:null\n"])
```

LANGUAGE: javascript
CODE:

```
self.__next_f.push([1, "11:{\"metadata\":[[\"$\",\"title\",\"0\",{\"children\":\"Vue 组件编辑器\"}],[\"$\",\"meta\",\"1\",{\"name\":\"description\",\"content\":\"Vue 组件实时编辑和预览工具\"}],[\"$\",\"meta\",\"2\",{\"name\":\"keywords\",\"content\":\"Vue,组件编辑,Sandpack,预览\"}],[\"$\",\"meta\",\"3\",{\"name\":\"robots\",\"content\":\"noindex, nofollow\"}]],\"error\":null,\"digest\":\"$undefined\"}\nb:{\"metadata\":\"$11:metadata\",\"error\":null,\"digest\":\"$undefined\"}\n"])
```

---

TITLE: Page Rendering Logic
DESCRIPTION: This snippet details the rendering logic for a page, including handling of 'not found' states and loading indicators. It uses a structure common in modern JavaScript frameworks, defining component hierarchy and conditional rendering.

SOURCE: https://github.com/helloggx/shadcn-vue-mcp/blob/fast-agent/src/server/previewer/404.html#_snippet_4

LANGUAGE: javascript
CODE:

```
self.__next_f.push([1, "f:\"$Sreact.suspense\"\n10:I[4911,[],\"AsyncMetadata\"]\n6:[\"$\",\"$f\",null,{\"fallback\":null,\"children\":[\"$\",\"$L10\",null,{\"promise\":\"$@11\"}]}]\n"])
```

LANGUAGE: javascript
CODE:

```
self.__next_f.push([1, "9:null\n"])
```

LANGUAGE: javascript
CODE:

```
self.__next_f.push([1, "d:[[\"$\",\"meta\",\"0\",{\"charSet\":\"utf-8\"}],[\"$\",\"meta\",\"1\",{\"name\":\"viewport\",\"content\":\"width=device-width, initial-scale=1\"}]]\n8:null\n"])
```

LANGUAGE: javascript
CODE:

```
self.__next_f.push([1, "11:{\"metadata\":[[\"$\",\"title\",\"0\",{\"children\":\"Vue 组件编辑器\"}],[\"$\",\"meta\",\"1\",{\"name\":\"description\",\"content\":\"Vue 组件实时编辑和预览工具\"}],[\"$\",\"meta\",\"2\",{\"name\":\"keywords\",\"content\":\"Vue,组件编辑,Sandpack,预览\"}],[\"$\",\"meta\",\"3\",{\"name\":\"robots\",\"content\":\"noindex, nofollow\"}]],\"error\":null,\"digest\":\"$undefined\"}\nb:{\"metadata\":\"$11:metadata\",\"error\":null,\"digest\":\"$undefined\"}\n"])
```

---

TITLE: MCP Configuration for IDE Integration
DESCRIPTION: This JSON configuration file is used to integrate the MCP (Multi-Cloud Platform) service into your IDE. It specifies the connection URL for the Smithery service, which includes API keys and profile information for authentication and communication.

SOURCE: https://github.com/helloggx/shadcn-vue-mcp/blob/fast-agent/README.md#_snippet_0

LANGUAGE: json
CODE:

```
{
  "servers": {
    "shadcn-vue-mcp": {
      "url": "https://server.smithery.ai/@HelloGGX/shadcn-vue-mcp/mcp?api_key=xxxx&profile=linguistic-landfowl-TWeEt8"
    }
  }
}
```

---

TITLE: Adding a New Prompt
DESCRIPTION: Illustrates the process of defining a new prompt template and registering it within the MCP system, including defining its arguments and loading logic.

SOURCE: https://github.com/helloggx/shadcn-vue-mcp/blob/fast-agent/src/core/prompts/README.md#_snippet_2

LANGUAGE: typescript
CODE:

```
export const NEW_PROMPT_TEMPLATE = `
Your prompt template here...
`;

server.addPrompt({
  name: "new-prompt-name",
  description: "Clear description of the prompt purpose",
  arguments: [
    {
      name: "paramName",
      description: "Parameter description",
      required: true,
    },
  ],
  load: async ({ paramName }) => {
    return `${NEW_PROMPT_TEMPLATE}
    Parameter: ${paramName}`;
  },
});
```

---

TITLE: shadcn/vue Component Prompts
DESCRIPTION: Defines various MCP prompts for interacting with shadcn/vue components, detailing their purpose, parameters, and typical use cases.

SOURCE: https://github.com/helloggx/shadcn-vue-mcp/blob/fast-agent/src/core/prompts/README.md#_snippet_3

LANGUAGE: APIDOC
CODE:

```
Prompt: component-filter-guide
Purpose: 根据UI需求筛选和选择合适的shadcn/vue组件
Parameters:
  - uiDescription (必需): UI界面描述
  - requirements (可选): 特定需求或约束
Use Case: 当你需要为特定UI需求选择最合适的组件时

Prompt: component-analysis
Purpose: 全面分析shadcn/vue组件文档和使用指导
Parameters:
  - componentName (必需): 要分析的组件名称 (kebab-case)
  - focusArea (可选): 聚焦领域 ('overview', 'props', 'examples', 'integration', 'troubleshooting')
Use Case: 深入了解特定组件的功能、API和最佳实践

Prompt: component-implementation
Purpose: 生成生产就绪的shadcn/vue组件实现代码
Parameters:
  - componentName (必需): 要实现的组件名称 (kebab-case)
  - useCase (必需): 具体用例或需求
  - complexity (可选): 实现复杂度 ('basic', 'intermediate', 'advanced')
Use Case: 需要快速生成组件实现代码时

Prompt: component-troubleshooting
Purpose: 诊断和解决shadcn/vue组件问题
Parameters:
  - componentName (必需): 有问题的组件名称 (kebab-case)
  - issue (必需): 问题描述
  - context (可选): 额外上下文信息
Use Case: 遇到组件相关问题需要调试时

Prompt: component-comparison
Purpose: 比较不同的shadcn/vue组件以帮助选择决策
Parameters:
  - components (必需): 要比较的组件列表 (逗号分隔)
  - criteria (可选): 特定比较标准
Use Case: 在多个相似组件间做选择时

Prompt: component-best-practices
Purpose: 提供shadcn/vue组件使用的最佳实践和指导
Parameters:
  - componentName (必需): 组件名称或 'general'
  - context (可选): 特定上下文
Use Case: 学习组件最佳实践和规范

Prompt: component-migration
Purpose: 组件版本间或替代方案的迁移指导
Parameters:
  - fromComponent (必需): 当前组件或库
  - toComponent (必需): 目标shadcn/vue组件
  - codebase (可选): 代码库描述
Use Case: 需要迁移到shadcn/vue组件时
```

---

TITLE: Inject Favicon Links
DESCRIPTION: Injects favicon and apple-touch-icon links into the document head. This script ensures that the correct icons are loaded for the browser tab.

SOURCE: https://github.com/helloggx/shadcn-vue-mcp/blob/fast-agent/src/server/previewer/404/index.html#_snippet_0

LANGUAGE: javascript
CODE:

```
document.querySelectorAll('body link[rel="icon"], body link[rel="apple-touch-icon"]').forEach(el => document.head.appendChild(el))
```

---

TITLE: Inject Favicon Links
DESCRIPTION: Injects favicon and apple-touch-icon links into the document head. This script ensures that the correct icons are loaded for the browser tab.

SOURCE: https://github.com/helloggx/shadcn-vue-mcp/blob/fast-agent/src/server/previewer/404.html#_snippet_0

LANGUAGE: javascript
CODE:

```
document.querySelectorAll('body link[rel="icon"], body link[rel="apple-touch-icon"]').forEach(el => document.head.appendChild(el))
```

---

TITLE: AI-Powered Component Generation and Management Tools
DESCRIPTION: This section details the core tools and features provided by the project for AI-driven development. It covers requirement structuring, component documentation access, filtering, quality checks, and smart code generation, outlining their functionalities and parameters.

SOURCE: https://github.com/helloggx/shadcn-vue-mcp/blob/fast-agent/README.md#_snippet_1

LANGUAGE: APIDOC
CODE:

```
requirement-structuring:
  description: Analyzes natural language requirements and converts them into a structured JSON format.
  parameters:
    - name: natural_language_requirement
      type: string
      description: The user's requirement described in natural language.
  output:
    type: json
    description: Structured JSON format representing the requirement, including core functionality, essential features, user interaction, and edge case analysis.
  notes: Built-in user interaction and edge case analysis.
```

LANGUAGE: APIDOC
CODE:

```
component-usage-doc:
  description: Provides real-time access to shadcn-vue component documentation with interactive previews and detailed usage examples.
  parameters:
    - name: component_name
      type: string
      description: The name of the shadcn-vue component to query.
  output:
    type: markdown | html
    description: Detailed documentation including API references, usage examples, and interactive previews. Supports markdown rendering in browser.
  notes: Real-time access, interactive preview of component variants, built-in markdown rendering.
```

LANGUAGE: APIDOC
CODE:

```
components-filter:
  description: A smart component recommendation system that supports multi-language description parsing and component relationship analysis.
  parameters:
    - name: description_query
      type: string
      description: Natural language query or description of the desired component.
    - name: language
      type: string
      description: The language of the description query (e.g., 'en', 'es').
  output:
    type: array
    description: A list of recommended components matching the query, with usage frequency statistics and weighting.
  notes: Supports multi-language description parsing, component relationship analysis, usage frequency statistics.
```

LANGUAGE: APIDOC
CODE:

```
component-quality-check:
  description: Performs automated code quality assessment, including accessibility compliance, performance optimization suggestions, and best practices validation.
  parameters:
    - name: code_snippet
      type: string
      description: The code snippet or component code to analyze.
  output:
    type: object
    description: A report detailing quality assessment results, including A11y compliance, performance suggestions, and best practices adherence.
  notes: Automated code quality assessment, A11y (Accessibility) compliance checking, performance optimization suggestions, best practices validation.
```

LANGUAGE: APIDOC
CODE:

```
component-builder:
  description: AI-powered component generation tool that integrates shadcn-vue and Tailwind CSS, ensuring TypeScript type safety and built-in best practices.
  parameters:
    - name: requirement
      type: string
      description: Natural language description of the UI component to generate.
    - name: framework
      type: string
      default: shadcn-vue
      description: The UI framework to use (defaults to shadcn-vue).
    - name: styling
      type: string
      default: tailwindcss
      description: The styling library to use (defaults to tailwindcss).
  output:
    type: code
    description: Generated code for the UI component, adhering to TypeScript type safety and project best practices.
  notes: AI-powered generation, shadcn-vue and Tailwind CSS integration, TypeScript type safety, built-in best practices.
```

---

TITLE: Next.js Client-Side Rendering Data
DESCRIPTION: This data structure, likely internal to Next.js (\_\_next_f), details the client-side rendering process. It includes information about React fragments, chunk loading, metadata boundaries, and the structure of the application's HTML and routing. It also contains loading states ('加载中...') and error handling for 404 pages.

SOURCE: https://github.com/helloggx/shadcn-vue-mcp/blob/fast-agent/src/server/previewer/index.html#_snippet_1

LANGUAGE: json
CODE:

```
{
  "__next_f": [
    [0],
    [1, "1:\"$Sreact.fragment\"\n2:I[7555,[],\"\"]\n3:I[1901,[\"39\",\"static/chunks/app/error-39d0badb75114920.js\"],\"default\"]\n4:I[1295,[],\"\"]\n5:I[894,[],\"ClientPageRoot\"]\n6:I[7058,[\"193\",\"static/chunks/e58a7f8f-9475e998f9e8dc00.js\",\"79\",\"static/chunks/363642f4-4fe67a4c95bc5f91.js\",\"515\",\"static/chunks/515-f848687aad235e83.js\",\"974\",\"static/chunks/app/page-088ea360da1c6a2a.js\"],\"default\"]\n9:I[9665,[],\"MetadataBoundary\"]\nb:I[9665,[],\"OutletBoundary\"]\ne:I[4911,[],\"AsyncMetadataOutlet\"]\n10:I[9665,[],\"ViewportBoundary\"]\n12:I[6614,[],\"\"]\n:HL[\"/_next/static/css/c158ef89d2804c24.css\",\"style\"]\n"],
    [1, "0:{\"P\":null,\"b\":\"UgVuAQ9Om1DRX9WwBrZM6\",\"p\":\"\",\"c\":[\"\",\"\"],\"i\":false,\"f\":[[[\"\",{\"children\":[\"\_\_PAGE\_\",{}]},\"$undefined\",\"$undefined\",true],[\"\",[\"$\",\"$1\",\"c\",{\"children\":[[[\"$\",\"link\",\"0\",{\"rel\":\"stylesheet\",\"href\":\"/_next/static/css/c158ef89d2804c24.css\",\"precedence\":\"next\",\"crossOrigin\":\"$undefined\",\"nonce\":\"$undefined\"}]],[\"$\",\"html\",null,{\"lang\":\"zh-CN\",\"children\":[\"$\",\"body\",null,{\"className\":\"bg-gray-50 min-h-screen\",\"children\":[\"$\",\"main\",null,{\"className\":\"min-h-screen\",\"children\":[\"$\",\"$L2\",null,{\"parallelRouterKey\":\"children\",\"error\":\"$3\",\"errorStyles\":[],\"errorScripts\":[],\"template\":[\"$\",\"$L4\",null,{}],\"templateStyles\":\"$undefined\",\"templateScripts\":\"$undefined\",\"notFound\":[[[\"$\",\"title\",null,{\"children\":\"404: This page could not be found.\"}],[\"$\",\"div\",null,{\"style\":{\"fontFamily\":\"system-ui,\\\"Segoe UI\\\",Roboto,Helvetica,Arial,sans-serif,\\\"Apple Color Emoji\\\",\\\"Segoe UI Emoji\\\"},\"height\":\"100vh\",\"textAlign\":\"center\",\"display\":\"flex\",\"flexDirection\":\"column\",\"alignItems\":\"center\",\"justifyContent\":\"center\"},\"children\":[\"$\",\"div\",null,{\"children\":[[[\"$\",\"style\",null,{\"dangerouslySetInnerHTML\":{\"\_\_html\":\"body{color:#000;background:#fff;margin:0}.next-error-h1{border-right:1px solid rgba(0,0,0,.3)}@media (prefers-color-scheme:dark){body{color:#fff;background:#000}.next-error-h1{border-right:1px solid rgba(255,255,255,.3)}}\"}}],[[\"$\",\"h1\",null,{\"className\":\"next-error-h1\",\"style\":{\"display\":\"inline-block\",\"margin\":\"0 20px 0 0\",\"padding\":\"0 23px 0 0\",\"fontSize\":24,\"fontWeight\":500,\"verticalAlign\":\"top\",\"lineHeight\":\"49px\"},\"children\":404}],[\"$\",\"div\",null,{\"style\":{\"display\":\"inline-block\"},\"children\":[\"$\",\"h2\",null,{\"style\":{\"fontSize\":14,\"fontWeight\":400,\"lineHeight\":\"49px\",\"margin\":0},\"children\":\"This page could not be found.\"}]}]]}]}]]],\"forbidden\":\"$undefined\",\"unauthorized\":\"$undefined\"}]}]}]}]],[\"\",[\"$\",\"$1\",\"c\",{\"children\":[[[\"$\",\"$L5\",null,{\"Component\":\"$6\",\"searchParams\":{},\"params\":{},\"promises\":[\"$@7\",\"$@8\"]}]],[[\"$\",\"$L9\",null,{\"children\":\"$La\"}]],null,[[\"$\",\"$Lb\",null,{\"children\":[\"$Lc\",\"$Ld\",[[\"$\",\"$Le\",null,{\"promise\":\"$@f\"}]]]}]]}]}},{},null,false],[[[\"$\",\"div\",\"l\",{\"className\":\"flex justify-center items-center min-h-screen\",\"children\":[[\"$\",\"div\",null,{\"className\":\"flex flex-col items-center space-y-4\",\"children\":[[[\"$\",\"div\",null,{\"className\":\"animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500\"}],[[\"$\",\"p\",null,{\"className\":\"text-lg text-gray-600\",\"children\":\"加载中...\"}]]]}]]],[],[]],false],[[[\"$\",\"$1\",\"h\",{\"children\":[null,[[\"$\",\"$1\",\"itYAEl53UmF86wioqr1Of\",{\"children\":[[[\"$\",\"$L10\",null,{\"children\":\"$L11\"}]],null]}]],null]]},false]]],\"m\":\"$undefined\",\"G\":[\"$12\",\"$undefined\"],\"s\":false,\"S\":true}
"],
    [1, "13:\"$Sreact.suspense\"\n14:I[4911,[],\"AsyncMetadata\"]\n7:{}\n8:{}\na:[\"$\",\"$13\",null,{\"fallback\":null,\"children\":[\"$\",\"$L14\",null,{\"promise\":\"$@15\"}]}]\n"],
    [1, "d:null\n"],
    [1, "11:[[\"$\",\"meta\",\"0\",{\"charSet\":\"utf-8\"}],[\"$\",""]]
  ]
}
```

---

TITLE: Next.js Internal Data Structure (404)
DESCRIPTION: Represents an internal data structure used by Next.js for rendering a 404 error page. It details the page structure, including metadata, template, and not-found components, along with associated styles.

SOURCE: https://github.com/helloggx/shadcn-vue-mcp/blob/fast-agent/src/server/previewer/404.html#_snippet_2

LANGUAGE: javascript
CODE:

```
self.__next_f.push([1,"0:{\"P\":null,\"b\":\"UgVuAQ9Om1DRX9WwBrZM6\",\"p\":\"\",\"c\":[\"\",\"_not-found\",\"\"],\"i\":false,\"f\":[[[\"\",{\"children\":[\"/\_not-found\",{\"children\":[\"\_\_PAGE\_\",{}]}]},\"$undefined\",\"$undefined\",true],[\"\",[\"$\",\"$1\",\"c\",{\"children\":[[[\"$\",\"link\",\"0\",{\"rel\":\"stylesheet\",\"href\":\"/\_next/static/css/c158ef89d2804c24.css\",\"precedence\":\"next\",\"crossOrigin\":\"$undefined\",\"nonce\":\"$undefined\"}]],[\"$\",\"html\",null,{\"lang\":\"zh-CN\",\"children\":[\"$\",\"body\",null,{\"className\":\"bg-gray-50 min-h-screen\",\"children\":[\"$\",\"main\",null,{\"className\":\"min-h-screen\",\"children\":[\"$\",\"$L2\",null,{\"parallelRouterKey\":\"children\",\"error\":\"$3\",\"errorStyles\":[],\"errorScripts\":[],\"template\":[\"$\",\"$L4\",null,{}],\"templateStyles\":\"$undefined\",\"templateScripts\":\"$undefined\",\"notFound\":[[[\"$\",\"title\",null,{\"children\":\"404: This page could not be found.\"}],[\"$\",\"div\",null,{\"style\":{\"fontFamily\":\"system-ui,\\\"Segoe UI\\\",Roboto,Helvetica,Arial,sans-serif,\\\"Apple Color Emoji\\\",\\\"Segoe UI Emoji\\\"\",\"height\":\"100vh\",\"textAlign\":\"center\",\"display\":\"flex\",\"flexDirection\":\"column\",\"alignItems\":\"center\",\"justifyContent\":\"center\"},\"children\":[\"$\",\"div\",null,{\"children\":[[\"$\",\"style\",null,{\"dangerouslySetInnerHTML\":{\"\__html\":\"body{color:#000;background:#fff;margin:0}.next-error-h1{border-right:1px solid rgba(0,0,0,.3)}@media (prefers-color-scheme:dark){body{color:#fff;background:#000}.next-error-h1{border-right:1px solid rgba(255,255,255,.3)}}\"}}],[\"$\",\"h1\",null,{\"className\":\"next-error-h1\",\"style\":{\"display\":\"inline-block\",\"margin\":\"0 20px 0 0\",\"padding\":\"0 23px 0 0\",\"fontSize\":24,\"fontWeight\":500,\"verticalAlign\":\"top\",\"lineHeight\":\"49px\"},\"children\":404}],[\"$\",\"div\",null,{\"style\":{\"display\":\"inline-block\"},\"children\":[\"$\",\"h2\",null,{\"style\":{\"fontSize\":14,\"fontWeight\":400,\"lineHeight\":\"49px\",\"margin\":0},\"children\":\"This page could not be found.\"}]}]]}]}]],[]],\"forbidden\":\"$undefined\",\"unauthorized\":\"$undefined\"}]}]}]}]]}],{\"children\":[\"/\_not-found\",[\"$\",\"$1\",\"c\",{\"children\":[null,[\"$\",\"$L2\",null,{\"parallelRouterKey\":\"children\",\"error\":\"$undefined\",\"errorStyles\":\"$undefined\",\"errorScripts\":\"$undefined\",\"template\":[\"$\",\"$L4\",null,{}],\"templateStyles\":\"$undefined\",\"templateScripts\":\"$undefined\",\"notFound\":\"$undefined\",\"forbidden\":\"$undefined\",\"unauthorized\":\"$undefined\"}]]}],{\"children\":[\"\_\_PAGE\_\",[\"$\",\"$1\",\"c\",{\"children\":[[[\"$\",\"title\",null,{\"children\":\"404: This page could not be found.\"}],[\"$\",\"div\",null,{\"style\":\"$0:f:0:1:1:props:children:1:props:children:props:children:props:children:props:notFound:0:1:props:style\",\"children\":[\"$\",\"div\",null,{\"children\":[[\"$\",\"style\",null,{\"dangerouslySetInnerHTML\":{\"\__html\":\"body{color:#000;background:#fff;margin:0}.next-error-h1{border-right:1px solid rgba(0,0,0,.3)}@media (prefers-color-scheme:dark){body{color:#fff;background:#000}.next-error-h1{border-right:1px solid rgba(255,255,255,.3)}}\"}}],[\"$\",\"h1\",null,{\"className\":\"next-error-h1\",\"style\":\"$0:f:0:1:1:props:children:1:props:children:props:children:props:children:props:notFound:0:1:props:children:props:children:1:props:style\",\"children\":404}],[\"$\",\"div\",null,{\"style\":\"$0:f:0:1:1:props:children
```

---

TITLE: Next.js Internal Data Structure (404)
DESCRIPTION: Represents an internal data structure used by Next.js for rendering a 404 error page. It details the page structure, including metadata, template, and not-found components, along with associated styles.

SOURCE: https://github.com/helloggx/shadcn-vue-mcp/blob/fast-agent/src/server/previewer/404/index.html#_snippet_2

LANGUAGE: javascript
CODE:

```
self.__next_f.push([1,"0:{\"P\":null,\"b\":\"UgVuAQ9Om1DRX9WwBrZM6\",\"p\":\"\",\"c\":[\"\",\"_not-found\",\"\"],\"i\":false,\"f\":[[[\"\",{\"children\":[\"/\_not-found\",{\"children\":[\"\_\_PAGE\_\",{}]}]},\"$undefined\",\"$undefined\",true],[\"\",[\"$\",\"$1\",\"c\",{\"children\":[[[\"$\",\"link\",\"0\",{\"rel\":\"stylesheet\",\"href\":\"/\_next/static/css/c158ef89d2804c24.css\",\"precedence\":\"next\",\"crossOrigin\":\"$undefined\",\"nonce\":\"$undefined\"}]],[\"$\",\"html\",null,{\"lang\":\"zh-CN\",\"children\":[\"$\",\"body\",null,{\"className\":\"bg-gray-50 min-h-screen\",\"children\":[\"$\",\"main\",null,{\"className\":\"min-h-screen\",\"children\":[\"$\",\"$L2\",null,{\"parallelRouterKey\":\"children\",\"error\":\"$3\",\"errorStyles\":[],\"errorScripts\":[],\"template\":[\"$\",\"$L4\",null,{}],\"templateStyles\":\"$undefined\",\"templateScripts\":\"$undefined\",\"notFound\":[[[\"$\",\"title\",null,{\"children\":\"404: This page could not be found.\"}],[\"$\",\"div\",null,{\"style\":{\"fontFamily\":\"system-ui,\\\"Segoe UI\\\",Roboto,Helvetica,Arial,sans-serif,\\\"Apple Color Emoji\\\",\\\"Segoe UI Emoji\\\"\",\"height\":\"100vh\",\"textAlign\":\"center\",\"display\":\"flex\",\"flexDirection\":\"column\",\"alignItems\":\"center\",\"justifyContent\":\"center\"},\"children\":[\"$\",\"div\",null,{\"children\":[[\"$\",\"style\",null,{\"dangerouslySetInnerHTML\":{\"\__html\":\"body{color:#000;background:#fff;margin:0}.next-error-h1{border-right:1px solid rgba(0,0,0,.3)}@media (prefers-color-scheme:dark){body{color:#fff;background:#000}.next-error-h1{border-right:1px solid rgba(255,255,255,.3)}}\"}}],[\"$\",\"h1\",null,{\"className\":\"next-error-h1\",\"style\":{\"display\":\"inline-block\",\"margin\":\"0 20px 0 0\",\"padding\":\"0 23px 0 0\",\"fontSize\":24,\"fontWeight\":500,\"verticalAlign\":\"top\",\"lineHeight\":\"49px\"},\"children\":404}],[\"$\",\"div\",null,{\"style\":{\"display\":\"inline-block\"},\"children\":[\"$\",\"h2\",null,{\"style\":{\"fontSize\":14,\"fontWeight\":400,\"lineHeight\":\"49px\",\"margin\":0},\"children\":\"This page could not be found.\"}]}]]}]}]],[]],\"forbidden\":\"$undefined\",\"unauthorized\":\"$undefined\"}]}]}]}]]}],{\"children\":[\"/\_not-found\",[\"$\",\"$1\",\"c\",{\"children\":[null,[\"$\",\"$L2\",null,{\"parallelRouterKey\":\"children\",\"error\":\"$undefined\",\"errorStyles\":\"$undefined\",\"errorScripts\":\"$undefined\",\"template\":[\"$\",\"$L4\",null,{}],\"templateStyles\":\"$undefined\",\"templateScripts\":\"$undefined\",\"notFound\":\"$undefined\",\"forbidden\":\"$undefined\",\"unauthorized\":\"$undefined\"}]]}],{\"children\":[\"\_\_PAGE\_\",[\"$\",\"$1\",\"c\",{\"children\":[[[\"$\",\"title\",null,{\"children\":\"404: This page could not be found.\"}],[\"$\",\"div\",null,{\"style\":\"$0:f:0:1:1:props:children:1:props:children:props:children:props:children:props:notFound:0:1:props:style\",\"children\":[\"$\",\"div\",null,{\"children\":[[\"$\",\"style\",null,{\"dangerouslySetInnerHTML\":{\"\__html\":\"body{color:#000;background:#fff;margin:0}.next-error-h1{border-right:1px solid rgba(0,0,0,.3)}@media (prefers-color-scheme:dark){body{color:#fff;background:#000}.next-error-h1{border-right:1px solid rgba(255,255,255,.3)}}\"}}],[\"$\",\"h1\",null,{\"className\":\"next-error-h1\",\"style\":\"$0:f:0:1:1:props:children:1:props:children:props:children:props:children:props:notFound:0:1:props:children:props:children:1:props:style\",\"children\":404}],[\"$\",\"div\",null,{\"style\":\"$0:f:0:1:1:props:children
```
