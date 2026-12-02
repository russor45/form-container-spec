import { fileURLToPath } from 'node:url'
import angular from '@analogjs/vite-plugin-angular'
import { playwright } from '@vitest/browser-playwright'
import { searchForWorkspaceRoot } from 'vite'
import { defineConfig } from 'vitest/config'

const here = fileURLToPath(new URL('.', import.meta.url))
const conformance = fileURLToPath(new URL('../../conformance', import.meta.url))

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
