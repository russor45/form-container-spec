========================
CODE SNIPPETS
========================
TITLE: E2E Test Setup Example
DESCRIPTION: Example of setting up the test context for end-to-end testing using @nuxt/test-utils/e2e.

SOURCE: https://github.com/nuxt/nuxt/blob/main/docs/1.getting-started/17.testing.md#_snippet_22

LANGUAGE: ts
CODE:

```
import { describe, test } from 'vitest'
import { setup, $fetch } from '@nuxt/test-utils/e2e'

describe('My test', async () => {
  await setup({
    // test context options
  })

  test('my test', () => {
    // ...
  })
})
```

---

TITLE: useNuxt Example: Setup Transpilation
DESCRIPTION: An example showing how to use `useNuxt` within a Nuxt module setup to conditionally modify build transpilation options based on the builder.

SOURCE: https://github.com/nuxt/nuxt/blob/main/docs/3.api/5.kit/6.context.md#_snippet_2

LANGUAGE: ts
CODE:

```
import { useNuxt } from '@nuxt/kit'

export const setupTranspilation = () => {
  const nuxt = useNuxt()

  if (nuxt.options.builder === '@nuxt/webpack-builder') {
    nuxt.options.build.transpile ||= []
    nuxt.options.build.transpile.push('xstate')
  }
}
```

---

TITLE: Start Nuxt Development Server
DESCRIPTION: Run your Nuxt application in development mode. These commands start the server and often automatically open the application in your default browser. The `-o` or `--open` flag controls this behavior.

SOURCE: https://github.com/nuxt/nuxt/blob/main/docs/1.getting-started/02.installation.md#_snippet_3

LANGUAGE: npm
CODE:

```
npm run dev -- -o
```

LANGUAGE: yarn
CODE:

```
yarn dev --open
```

LANGUAGE: pnpm
CODE:

```
pnpm dev -o
```

LANGUAGE: bun
CODE:

```
bun run dev -o

# To use the Bun runtime during development
bun --bun run dev -o
```

LANGUAGE: deno
CODE:

```
deno run dev -o
```

---

TITLE: Install Nuxt 4
DESCRIPTION: Install the Nuxt 4 package to begin the migration process. These commands specify the Nuxt 4 version using different package managers.

SOURCE: https://github.com/nuxt/nuxt/blob/main/docs/1.getting-started/18.upgrade.md#_snippet_1

LANGUAGE: bash
CODE:

```
npm install nuxt@^4.0.0
```

LANGUAGE: bash
CODE:

```
yarn add nuxt@^4.0.0
```

LANGUAGE: bash
CODE:

```
pnpm add nuxt@^4.0.0
```

LANGUAGE: bash
CODE:

```
bun add nuxt@^4.0.0
```

---

TITLE: useNuxt Example: Module Integration
DESCRIPTION: An example demonstrating how to import and use the `setupTranspilation` function (which uses `useNuxt`) within a Nuxt module's `defineNuxtModule` setup.

SOURCE: https://github.com/nuxt/nuxt/blob/main/docs/3.api/5.kit/6.context.md#_snippet_3

LANGUAGE: ts
CODE:

```
import { defineNuxtModule } from '@nuxt/kit'
import { setupTranspilation } from './setupTranspilation'

export default defineNuxtModule({
  setup () {
    setupTranspilation()
  },
})
```

---

TITLE: Install Nuxt Module Programmatically (`installModule`)
DESCRIPTION: Provides documentation for the `installModule` function, which allows programmatic installation of Nuxt modules. It details the function signature, parameters, and usage with examples.

SOURCE: https://github.com/nuxt/nuxt/blob/main/docs/3.api/5.kit/1.modules.md#_snippet_6

LANGUAGE: APIDOC
CODE:

````
installModule

Install specified Nuxt module programmatically. This is helpful when your module depends on other modules. You can pass the module options as an object to `inlineOptions` and they will be passed to the module's `setup` function.

Type:
async function installModule (moduleToInstall: string | NuxtModule, inlineOptions?: any, nuxt?: Nuxt)

Parameters:
- moduleToInstall: The module to install. Can be either a string with the module name or a module object itself.
- inlineOptions: An object with the module options to be passed to the module's `setup` function.
- nuxt: Nuxt instance. If not provided, it will be retrieved from the context via `useNuxt()` call.

Usage Example:
```ts
import { defineNuxtModule, installModule } from '@nuxt/kit'

export default defineNuxtModule({
  async setup () {
    // will install @nuxtjs/fontaine with Roboto font and Impact fallback
    await installModule('@nuxtjs/fontaine', {
      // module configuration
      fonts: [
        {
          family: 'Roboto',
          fallbacks: ['Impact'],
          fallbackName: 'fallback-a',
        }
      ]
    })
  }
})
````

Another Example:

```ts
import { defineNuxtModule, installModule } from '@nuxt/kit'

export default defineNuxtModule({
  async setup(options, nuxt) {
    // will install @nuxtjs/fontaine with Roboto font and Impact fallback
    await installModule('@nuxtjs/fontaine', {
      // module configuration
      fonts: [
        {
          family: 'Roboto',
          fallbacks: ['Impact'],
          fallbackName: 'fallback-a',
        },
      ],
    })
  },
})
```

```

----------------------------------------

TITLE: Nuxt 4 Example Folder Structure
DESCRIPTION: An illustration of the new default directory structure in Nuxt 4. This structure aims to improve performance and IDE type-safety by separating concerns.

SOURCE: https://github.com/nuxt/nuxt/blob/main/docs/1.getting-started/18.upgrade.md#_snippet_3

LANGUAGE: sh
CODE:
```

.output/
.nuxt/
app/
assets/
components/
composables/
layouts/
middleware/
pages/
plugins/
utils/
app.config.ts
app.vue
router.options.ts
content/
layers/
modules/
node_modules/
public/
shared/
server/
api/
middleware/
plugins/
routes/
utils/
nuxt.config.ts

```

----------------------------------------

TITLE: Define Nuxt Module Usage Example
DESCRIPTION: Demonstrates how to define a Nuxt module using `defineNuxtModule`. It includes meta information, default options, and a setup function that logs a message when the module is enabled.

SOURCE: https://github.com/nuxt/nuxt/blob/main/docs/3.api/5.kit/1.modules.md#_snippet_0

LANGUAGE: ts
CODE:
```

import { defineNuxtModule } from '@nuxt/kit'

export default defineNuxtModule({
meta: {
name: 'my-module',
configKey: 'myModule'
},
defaults: {
enabled: true
},
setup (options) {
if (options.enabled) {
console.log('My Nuxt module is enabled!')
}
}
})

```

----------------------------------------

TITLE: E2E Test Rendering and Assertion
DESCRIPTION: An example of an end-to-end test using `@nuxt/test-utils` and `vitest`. It sets up a Nuxt fixture, fetches a page, and asserts its content, illustrating the typical workflow for testing module rendering.

SOURCE: https://github.com/nuxt/nuxt/blob/main/docs/2.guide/3.going-further/3.modules.md#_snippet_36

LANGUAGE: javascript
CODE:
```

import { describe, it, expect } from 'vitest'
import { fileURLToPath } from 'node:url'
import { setup, $fetch } from '@nuxt/test-utils/e2e'

describe('ssr', async () => {
// Setup Nuxt with this fixture inside your test file
await setup({
rootDir: fileURLToPath(new URL('./fixtures/ssr', import.meta.url)),
})

it('renders the index page', async () => {
// Interact with the fixture using utilities from `@nuxt/test-utils`
const html = await $fetch('/')

    // Perform checks related to this fixture
    expect(html).toContain('<div>ssr</div>')

})
})

// 5. Repeat
describe('csr', async () => { /_ ... _/ })

```

----------------------------------------

TITLE: Nuxt Prepare CLI Command
DESCRIPTION: The 'nuxt prepare' command is used to initialize the Nuxt build environment by creating a .nuxt directory and generating necessary type definitions. It's particularly useful for setup in CI/CD pipelines or as part of a project's installation script.

SOURCE: https://github.com/nuxt/nuxt/blob/main/docs/3.api/4.commands/prepare.md#_snippet_0

LANGUAGE: APIDOC
CODE:
```

Nuxt Prepare Command:
npx nuxt prepare [ROOTDIR] [--dotenv] [--cwd=<directory>] [--logLevel=<silent|info|verbose>] [--envName]

Description:
Creates a .nuxt directory and generates types for the Nuxt application.

Arguments:
ROOTDIR: Specifies the root directory for the Nuxt project. Defaults to the current directory ('.').

Options:
--dotenv
Description: Path to a .env file to load environment variables. The path is relative to the root directory.
Type: string (optional)

    --cwd=<directory>
      Description: Explicitly specifies the working directory for the command. This option takes precedence over ROOTDIR.
      Type: string (optional)
      Default: '.'

    --logLevel=<silent|info|verbose>
      Description: Sets the verbosity level for build-time logs.
      Type: 'silent' | 'info' | 'verbose' (optional)
      Default: 'info'

    --envName
      Description: Specifies the environment name to use for resolving configuration overrides. For example, 'production' or 'development'.
      Type: string (optional)
      Default: 'production' (when building), 'development' (when running dev server)

Usage Example:
npx nuxt prepare
npx nuxt prepare ./my-nuxt-app --logLevel=verbose
npx nuxt prepare --dotenv .env.production --envName production

```

----------------------------------------

TITLE: Package Manager Enable Command
DESCRIPTION: Command to enable Corepack, which manages package manager versions. This is a one-time setup after Node.js installation to ensure projects use their specified package managers.

SOURCE: https://github.com/nuxt/nuxt/blob/main/docs/5.community/4.contribution.md#_snippet_4

LANGUAGE: bash
CODE:
```

corepack enable

```

----------------------------------------

TITLE: Create Nuxt Project
DESCRIPTION: Use these commands to create a new Nuxt starter project. Ensure you have Node.js installed. The command takes your desired project name as an argument.

SOURCE: https://github.com/nuxt/nuxt/blob/main/docs/1.getting-started/02.installation.md#_snippet_0

LANGUAGE: npm
CODE:
```

npm create nuxt@latest <project-name>

```

LANGUAGE: yarn
CODE:
```

yarn create nuxt@latest <project-name>

```

LANGUAGE: pnpm
CODE:
```

pnpm create nuxt@latest <project-name>

```

LANGUAGE: bun
CODE:
```

bun create nuxt@latest <project-name>

```

LANGUAGE: deno
CODE:
```

deno -A npm:create-nuxt@latest <project-name>

```

----------------------------------------

TITLE: Navigate to Project Directory
DESCRIPTION: Change your current directory to the newly created Nuxt project folder. This is necessary before running development commands.

SOURCE: https://github.com/nuxt/nuxt/blob/main/docs/1.getting-started/02.installation.md#_snippet_2

LANGUAGE: bash
CODE:
```

cd <project-name>

```

----------------------------------------

TITLE: Directory Structure Example
DESCRIPTION: Illustrates the standard directory structure for Nuxt components, showing how files within the components/ directory are automatically imported.

SOURCE: https://github.com/nuxt/nuxt/blob/main/docs/2.guide/2.directory-structure/1.app/1.components.md#_snippet_0

LANGUAGE: bash
CODE:
```

-| components/
---| AppHeader.vue
---| AppFooter.vue

```

----------------------------------------

TITLE: Nuxt ModulesDir Configuration Example
DESCRIPTION: Example of setting Nuxt's `modulesDir` configuration. This is used for path resolving and may be necessary for monorepository setups.

SOURCE: https://github.com/nuxt/nuxt/blob/main/docs/3.api/6.nuxt-config.md#_snippet_55

LANGUAGE: js
CODE:
```

export default {
modulesDir: ['../../node_modules']
}

```

----------------------------------------

TITLE: Nuxt Build and Generate Commands
DESCRIPTION: Commands for building and generating Nuxt applications. `nuxt build` creates a production-ready build, while `nuxt generate` creates a static site.

SOURCE: https://github.com/nuxt/nuxt/blob/main/docs/1.getting-started/01.introduction.md#_snippet_1

LANGUAGE: APIDOC
CODE:
```

nuxt generate

- Builds the application and generates a static site.
- Suitable for static hosting.

nuxt build

- Builds the application for production, typically with SSR capabilities.
- Can be deployed to various hosting environments.

```

----------------------------------------

TITLE: Nuxt E2E Test Setup with Target Host
DESCRIPTION: Demonstrates setting up Nuxt end-to-end tests using a target host URL. It shows how to import `setup` and `createPage` from `@nuxt/test-utils/e2e` and configure the `host` option for faster testing against a deployed or local server.

SOURCE: https://github.com/nuxt/nuxt/blob/main/docs/1.getting-started/17.testing.md#_snippet_23

LANGUAGE: ts
CODE:
```

import { setup, createPage } from '@nuxt/test-utils/e2e'
import { describe, it, expect } from 'vitest'

describe('login page', async () => {
await setup({
host: 'http://localhost:8787',
})

it('displays the email and password fields', async () => {
const page = await createPage('/login')
expect(await page.getByTestId('email').isVisible()).toBe(true)
expect(await page.getByTestId('password').isVisible()).toBe(true)
})
})

```

----------------------------------------

TITLE: Nuxt CLI Init Command API
DESCRIPTION: Detailed documentation for the arguments and options of the `create-nuxt` command. This includes parameter descriptions, default values, and supported choices for configuration.

SOURCE: https://github.com/nuxt/nuxt/blob/main/docs/3.api/4.commands/init.md#_snippet_1

LANGUAGE: APIDOC
CODE:
```

create-nuxt:
**init**(DIR="", --cwd=<directory>, -t, --template, -f, --force, --offline, --preferOffline, --no-install, --gitInit, --shell, --packageManager, --modules, --no-modules)
Arguments:
DIR: Project directory (string, optional, default="")
Options:
--cwd=<directory>: Specify the working directory (string, default=".")
-t, --template: Template name (string, optional)
-f, --force: Override existing directory (boolean, optional)
--offline: Force offline mode (boolean, optional)
--preferOffline: Prefer offline mode (boolean, optional)
--no-install: Skip installing dependencies (boolean, optional)
--gitInit: Initialize git repository (boolean, optional)
--shell: Start shell after installation in project directory (boolean, optional)
--packageManager: Package manager choice (string, optional, choices=["npm", "pnpm", "yarn", "bun"])
--modules: Nuxt modules to install (comma separated without spaces) (string, optional)
--no-modules: Skip module installation prompt (boolean, optional)
Environment Variables:
NUXI_INIT_REGISTRY: Set to a custom template registry. Default registry is loaded from nuxt/starter/templates.

```

----------------------------------------

TITLE: Install Other Modules with `installModule` in Nuxt Module
DESCRIPTION: This snippet demonstrates how to use the `installModule` utility from `@nuxt/kit` to integrate other Nuxt modules into your own. It shows how to install `@nuxtjs/tailwindcss` and configure it with specific options.

SOURCE: https://github.com/nuxt/nuxt/blob/main/docs/2.guide/3.going-further/3.modules.md#_snippet_26

LANGUAGE: ts
CODE:
```

import { defineNuxtModule, createResolver, installModule } from '@nuxt/kit'

export default defineNuxtModule<ModuleOptions>({
async setup (options, nuxt) {
const resolver = createResolver(import.meta.url)

    // We can inject our CSS file which includes Tailwind's directives
    nuxt.options.css.push(resolver.resolve('./runtime/assets/styles.css'))

    await installModule('@nuxtjs/tailwindcss', {
      // module configuration
      exposeConfig: true,
      config: {
        darkMode: 'class',
        content: {
          files: [
            resolver.resolve('./runtime/components/**/*.{vue,mjs,ts}'),
            resolver.resolve('./runtime/*.{mjs,js,ts}')
          ]
        }
      }
    })

}
})

```

----------------------------------------

TITLE: Example Directory Structure
DESCRIPTION: Illustrates a typical directory layout for a Nuxt component library, including the components and module definition files.

SOURCE: https://github.com/nuxt/nuxt/blob/main/docs/2.guide/2.directory-structure/1.app/1.components.md#_snippet_28

LANGUAGE: bash
CODE:
```

-| node_modules/
---| awesome-ui/
-----| components/
-------| Alert.vue
-------| Button.vue
-----| nuxt.ts
-| pages/
---| index.vue
-| nuxt.config.ts

```

----------------------------------------

TITLE: Install Nuxt ESLint Module
DESCRIPTION: Installs the official ESLint module for Nuxt.js projects using the `npx` command. This command automatically adds the module and prepares your project for ESLint integration, generating a configuration file upon application start.

SOURCE: https://github.com/nuxt/nuxt/blob/main/docs/2.guide/1.concepts/9.code-style.md#_snippet_0

LANGUAGE: bash
CODE:
```

npx nuxt module add eslint

```

----------------------------------------

TITLE: Runtime Hook Registration Example
DESCRIPTION: Demonstrates how to use the useRuntimeHook composable within a Vue component's setup script. This example registers a 'link:prefetch' hook that logs the prefetched link, and it will be automatically cleaned up when the component unmounts.

SOURCE: https://github.com/nuxt/nuxt/blob/main/docs/3.api/2.composables/use-runtime-hook.md#_snippet_1

LANGUAGE: vue
CODE:
```

<script setup lang="ts">
// Register a hook that runs every time a link is prefetched, but which will be
// automatically cleaned up (and not called again) when the component is unmounted
useRuntimeHook('link:prefetch', (link) => {
  console.log('Prefetching', link)
})
</script>

```

----------------------------------------

TITLE: Nuxt Monorepo Setup and Development Commands
DESCRIPTION: Essential bash commands for setting up the Nuxt.js monorepo development environment, running the project, testing, and maintaining code quality.

SOURCE: https://github.com/nuxt/nuxt/blob/main/docs/5.community/5.framework-contribution.md#_snippet_0

LANGUAGE: bash
CODE:
```

corepack enable

```

LANGUAGE: bash
CODE:
```

pnpm install --frozen-lockfile

```

LANGUAGE: bash
CODE:
```

pnpm dev:prepare

```

LANGUAGE: bash
CODE:
```

git checkout -b my-new-branch

```

LANGUAGE: bash
CODE:
```

pnpm dev

```

LANGUAGE: bash
CODE:
```

pnpm test

```

LANGUAGE: bash
CODE:
```

pnpm lint

```

LANGUAGE: bash
CODE:
```

pnpm lint --fix

```

----------------------------------------

TITLE: Conventional Commit Examples
DESCRIPTION: Examples of commit messages following the Conventional Commits specification. This format helps in automatically generating changelogs and understanding the nature of changes. It distinguishes between code changes (fix, feat) and documentation/maintenance changes (docs, chore).

SOURCE: https://github.com/nuxt/nuxt/blob/main/docs/5.community/4.contribution.md#_snippet_1

LANGUAGE: text
CODE:
```

fix: typo

```

LANGUAGE: text
CODE:
```

docs: fix typo

```

LANGUAGE: text
CODE:
```

feat(kit): add 'addMagicStuff' utility

```

----------------------------------------

TITLE: Open Project in VS Code
DESCRIPTION: After creating your project, you can open the project folder in Visual Studio Code using this command. Replace `<project-name>` with the actual name of your project directory.

SOURCE: https://github.com/nuxt/nuxt/blob/main/docs/1.getting-started/02.installation.md#_snippet_1

LANGUAGE: bash
CODE:
```

code <project-name>

```

----------------------------------------

TITLE: Initialize Nuxt Layer Project
DESCRIPTION: Command to create a new Nuxt layer project using the official starter template. This sets up a basic directory structure for a Nuxt layer.

SOURCE: https://github.com/nuxt/nuxt/blob/main/docs/2.guide/3.going-further/7.layers.md#_snippet_2

LANGUAGE: bash
CODE:
```

npm create nuxt -- --template layer nuxt-layer

```

----------------------------------------

TITLE: useCookie Usage Example
DESCRIPTION: Demonstrates the basic usage of the `useCookie` composable to get or set a cookie by its name, with optional configuration.

SOURCE: https://github.com/nuxt/nuxt/blob/main/docs/3.api/2.composables/use-cookie.md#_snippet_0

LANGUAGE: TypeScript
CODE:
```

const cookie = useCookie(name, options)

```

----------------------------------------

TITLE: Override noUncheckedIndexedAccess in nuxt.config.ts
DESCRIPTION: Provides an example of how to override the default 'noUncheckedIndexedAccess' TypeScript compiler option to 'false' within the Nuxt configuration file.

SOURCE: https://github.com/nuxt/nuxt/blob/main/docs/1.getting-started/18.upgrade.md#_snippet_39

LANGUAGE: ts
CODE:
```

export default defineNuxtConfig({
typescript: {
tsConfig: {
compilerOptions: {
noUncheckedIndexedAccess: false
}
}
}
})

```

----------------------------------------

TITLE: Create Nuxt CLI Command
DESCRIPTION: Initializes a fresh Nuxt project using the `create-nuxt` command. It leverages unjs/giget for project scaffolding and supports various options for customization.

SOURCE: https://github.com/nuxt/nuxt/blob/main/docs/3.api/4.commands/init.md#_snippet_0

LANGUAGE: bash
CODE:
```

npm create nuxt@latest [DIR] [--cwd=<directory>] [-t, --template] [-f, --force] [--offline] [--preferOffline] [--no-install] [--gitInit] [--shell] [--packageManager] [--modules] [--no-modules]

```

----------------------------------------

TITLE: Nuxt Server Lifecycle Steps
DESCRIPTION: Details the sequential execution of server-side components in a Nuxt application, starting from Nitro server setup to route middleware.

SOURCE: https://github.com/nuxt/nuxt/blob/main/docs/2.guide/1.concepts/10.nuxt-lifecycle.md#_snippet_0

LANGUAGE: APIDOC
CODE:
```

Nuxt Server Lifecycle:

1. Setup Nitro Server and Nitro Plugins (Once):

   - Initializes the Nitro server engine.
   - Executes plugins located in the `/server/plugins` directory.
   - Nitro plugins can handle errors, register shutdown hooks, or modify request lifecycle events.
   - Note: In serverless environments, plugins boot on each request but are not awaited.

2. Nitro Server Middleware:

   - Executes middleware defined in `server/middleware/` for every request.
   - Middleware is used for tasks like authentication, logging, or request transformation.
   - Warning: Returning a value from middleware terminates the request and sends it as the response; this should generally be avoided.

3. Initialize Nuxt and Execute Nuxt App Plugins:

   - Creates Vue and Nuxt instances.
   - Executes Nuxt server plugins, including built-in ones (Vue Router, unhead) and custom plugins from the `plugins/` directory (e.g., `myPlugin.ts`, `myServerPlugin.server.ts`).
   - Plugins execute in a specific order and may have dependencies.
   - Calls the `app:created` hook after plugin execution.

4. Route Validation:

   - Executes the `validate` method defined in `definePageMeta` before executing middleware.
   - The `validate` function (sync or async) validates dynamic route parameters.
   - Returns `true` for valid parameters, or `false`/`{ statusCode, statusMessage }` to terminate the request.

5. Execute Nuxt App Middleware:
   - Runs code before navigating to a route.
   - Types: Global route middleware, Named route middleware, Anonymous (inline) route middleware.
   - Global middleware runs on first entry and before every route navigation.
   - Named/anonymous middleware run on specified routes via the `middleware` property in page meta.
   - Server-side redirections send a `Location:` header, causing a new browser request and resetting application state unless persisted in cookies.

```

----------------------------------------

TITLE: Directory Structure for Server Components
DESCRIPTION: Example directory structure showing how to name server-only components with the '.server' suffix.

SOURCE: https://github.com/nuxt/nuxt/blob/main/docs/2.guide/2.directory-structure/1.app/1.components.md#_snippet_23

LANGUAGE: bash
CODE:
```

-| components/
---| HighlightedMarkdown.server.vue

```

----------------------------------------

TITLE: Register Unhead Plugins
DESCRIPTION: Demonstrates how to import and register `TemplateParamsPlugin` and `AliasSortingPlugin` within a Nuxt plugin setup to enable specific head management features.

SOURCE: https://github.com/nuxt/nuxt/blob/main/docs/1.getting-started/18.upgrade.md#_snippet_13

LANGUAGE: ts
CODE:
```

import { TemplateParamsPlugin, AliasSortingPlugin } from '@unhead/vue/plugins'

export default defineNuxtPlugin({
setup() {
const unhead = injectHead()
unhead.use(TemplateParamsPlugin)
unhead.use(AliasSortingPlugin)
}
})

```

----------------------------------------

TITLE: Nuxt Preview Command Usage
DESCRIPTION: Starts a server to preview your Nuxt application after the build command. The `start` command is an alias for `preview`. This command sets `process.env.NODE_ENV` to `production`.

SOURCE: https://github.com/nuxt/nuxt/blob/main/docs/3.api/4.commands/preview.md#_snippet_0

LANGUAGE: bash
CODE:
```

npx nuxt preview [ROOTDIR] [--cwd=<directory>] [--logLevel=<silent|info|verbose>] [--envName] [--dotenv] [-p, --port]

```

----------------------------------------

TITLE: Vue Example: Using useRouteAnnouncer
DESCRIPTION: Demonstrates how to use the `useRouteAnnouncer` composable within a Vue component's `<script setup>` block, accessing its message, politeness, and methods.

SOURCE: https://github.com/nuxt/nuxt/blob/main/docs/3.api/2.composables/use-route-announcer.md#_snippet_1

LANGUAGE: vue
CODE:
```

<script setup lang="ts">
  const { message, politeness, set, polite, assertive } = useRouteAnnouncer({
    politeness: 'assertive'
  })
</script>

```

----------------------------------------

TITLE: Nuxt `installModule` API Reference
DESCRIPTION: Provides the type signature and detailed parameter descriptions for the `installModule` function, explaining how to pass modules and their options.

SOURCE: https://github.com/nuxt/nuxt/blob/main/docs/3.api/5.kit/1.modules.md#_snippet_7

LANGUAGE: APIDOC
CODE:
```

installModule(moduleToInstall: string | NuxtModule, inlineOptions?: any, nuxt?: Nuxt)

Installs a specified Nuxt module programmatically. This is helpful when your module depends on other modules. You can pass the module options as an object to `inlineOptions` and they will be passed to the module's `setup` function.

Parameters:

- moduleToInstall: The module to install. Can be either a string with the module name or a module object itself.
  Type: string | NuxtModule
  Required: true
- inlineOptions: An object with the module options to be passed to the module's `setup` function.
  Type: any
  Required: false
- nuxt: Nuxt instance. If not provided, it will be retrieved from the context via `useNuxt()` call.
  Type: Nuxt
  Required: false

```

----------------------------------------

TITLE: Handle Nuxt Error in Component
DESCRIPTION: An example of how to check for and log a Nuxt error within a Vue component's script setup using the `useError` composable.

SOURCE: https://github.com/nuxt/nuxt/blob/main/docs/3.api/2.composables/use-error.md#_snippet_2

LANGUAGE: vue
CODE:
```

<script setup lang="ts">
const error = useError()

if (error.value) {
  console.error('Nuxt error:', error.value)
}
</script>

```

----------------------------------------

TITLE: Run Nuxt Generate Command (Bash)
DESCRIPTION: Executes the Nuxt generate command to build and pre-render the application. This command builds the site, stands up a Nuxt instance, and prerenders the root page and any linked pages it discovers. The output is placed in the `.output/public` directory, suitable for static hosting.

SOURCE: https://github.com/nuxt/nuxt/blob/main/docs/1.getting-started/15.prerendering.md#_snippet_0

LANGUAGE: bash
CODE:
```

npx nuxt generate

```

LANGUAGE: bash
CODE:
```

yarn nuxt generate

```

LANGUAGE: bash
CODE:
```

pnpm nuxt generate

```

LANGUAGE: bash
CODE:
```

bun x nuxt generate

```

----------------------------------------

TITLE: addPluginTemplate Usage Example
DESCRIPTION: Demonstrates how to use `addPluginTemplate` within a Nuxt module setup. It defines a plugin template that conditionally logs a message based on module options.

SOURCE: https://github.com/nuxt/nuxt/blob/main/docs/3.api/5.kit/9.plugins.md#_snippet_2

LANGUAGE: ts
CODE:
```

import { addPluginTemplate, defineNuxtModule } from '@nuxt/kit'

export default defineNuxtModule({
setup (options) {
addPluginTemplate({
filename: 'module-plugin.mjs',
getContents: () => `import { defineNuxtPlugin } from '#app/nuxt'
export default defineNuxtPlugin({
  name: 'module-plugin',
  setup (nuxtApp) {
    ${options.log ? 'console.log("Plugin install")' : ''}
  }
})`,
})
},
})

```

----------------------------------------

TITLE: addTemplate Usage Example (TypeScript)
DESCRIPTION: Demonstrates how to use the `addTemplate` function within a Nuxt module to generate a virtual file. It shows importing necessary utilities and defining module setup.

SOURCE: https://github.com/nuxt/nuxt/blob/main/docs/3.api/5.kit/10.templates.md#_snippet_0

LANGUAGE: ts
CODE:
```

import { addTemplate, defineNuxtModule } from '@nuxt/kit'
import { defu } from 'defu'

export default defineNuxtModule({
setup(options, nuxt) {
const globalMeta = defu(nuxt.options.app.head, {
charset: options.charset,
viewport: options.viewport
})

    addTemplate({
      filename: 'meta.config.mjs',
      getContents: () => 'export default ' + JSON.stringify({ globalMeta, mixinKey: 'setup' })
    })

}
})

```

----------------------------------------

TITLE: Install Nuxt Bridge and nuxi
DESCRIPTION: Install `@nuxt/bridge` and `nuxi` as development dependencies. These packages enable the bridge functionality and provide the necessary tools for the migration process.

SOURCE: https://github.com/nuxt/nuxt/blob/main/docs/6.bridge/1.overview.md#_snippet_2

LANGUAGE: bash
CODE:
```

npm install -D @nuxt/bridge nuxi

```

LANGUAGE: bash
CODE:
```

yarn add --dev @nuxt/bridge nuxi

```

LANGUAGE: bash
CODE:
```

pnpm add -D @nuxt/bridge nuxi

```

LANGUAGE: bash
CODE:
```

bun add -D @nuxt/bridge nuxi

````

----------------------------------------

TITLE: Define Page Metadata in Vue Component
DESCRIPTION: Example of using the `definePageMeta` compiler macro within a Vue component's script setup to specify page-specific metadata, such as the layout to be used.

SOURCE: https://github.com/nuxt/nuxt/blob/main/docs/3.api/3.utils/define-page-meta.md#_snippet_0

LANGUAGE: vue
CODE:
```ts
<script setup lang="ts">
definePageMeta({
  layout: 'default'
})
</script>
````
