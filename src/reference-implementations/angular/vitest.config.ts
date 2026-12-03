import { realpathSync } from 'node:fs'
import { sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import angular from '@analogjs/vite-plugin-angular'
import { playwright } from '@vitest/browser-playwright'
import { searchForWorkspaceRoot } from 'vite'
import { defineConfig } from 'vitest/config'

// The path as the file system spells it. `import.meta.url` keeps the case of the shell's working directory, so
// on Windows a terminal opened in `d:\…` gives a root of `d:/…`. The Angular plugin keys its compiled output by
// the real path (`D:/…`), so the lookups miss and Vite serves the plain TypeScript: the components compile at
// run time, and `templateUrl` fails with "Component 'FcsFormContainer' is not resolved".
const realDir = (url: URL) => realpathSync.native(fileURLToPath(url)) + sep

const here = realDir(new URL('.', import.meta.url))
const conformance = realDir(new URL('../../conformance', import.meta.url))

const project = (name: string, include: string[]) => ({
  extends: true as const,
  test: { name, include },
})

export default defineConfig({
  root: here,
  // Ahead-of-time compilation, as a consumer's build would do it.
  plugins: [angular({ tsconfig: `${here}tsconfig.spec.json`, jit: false, workspaceRoot: here })],
  server: {
    fs: { allow: [searchForWorkspaceRoot(here), here, conformance] },
  },
  optimizeDeps: {
    include: [
      '@angular/common',
      '@angular/compiler',
      '@angular/core',
      '@angular/forms',
      '@angular/platform-browser',
      '@form-container-protocol/conformance > axe-core',
    ],
  },
  test: {
    setupFiles: ['tests/setup.ts'],
    testTimeout: 15000,
    // Browser test files share one viewport, which the suite resizes.
    fileParallelism: false,
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: [{ browser: 'chromium' }],
      viewport: { width: 1280, height: 800 },
      screenshotFailures: false,
    },
    projects: [
      project('unit', ['tests/unit/**/*.spec.ts']),
      project('conformance-must', ['tests/conformance/must.spec.ts']),
      project('conformance-should', ['tests/conformance/should.spec.ts']),
    ],
  },
})
