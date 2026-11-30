import { playwright } from '@vitest/browser-playwright'
import { fileURLToPath } from 'node:url'
import { searchForWorkspaceRoot } from 'vite'
import { defineConfig } from 'vitest/config'

const suite = fileURLToPath(new URL('../../conformance', import.meta.url))

const shared = {
  server: { fs: { allow: [searchForWorkspaceRoot(process.cwd()), suite] } },
  optimizeDeps: {
    include: [
      '@form-container-protocol/conformance > axe-core',
      'lit',
      'lit/directive.js',
      'lit/directives/keyed.js',
    ],
  },
}

const browser = () => ({
  enabled: true,
  headless: true,
  provider: playwright(),
  instances: [{ browser: 'chromium' as const }],
  viewport: { width: 1280, height: 800 },
})

export default defineConfig({
  test: {
    projects: [
      { test: { name: 'unit', environment: 'node', include: ['tests/unit/**/*.test.ts'] } },
      { ...shared, test: { name: 'component', include: ['tests/component/**/*.test.ts'], browser: browser() } },
      { ...shared, test: { name: 'conformance-must', include: ['tests/conformance/must.test.ts'], browser: browser() } },
      { ...shared, test: { name: 'conformance-should', include: ['tests/conformance/should.test.ts'], browser: browser() } },
    ],
  },
})
