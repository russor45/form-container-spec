import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { playwright } from '@vitest/browser-playwright'
import { searchForWorkspaceRoot } from 'vite'
import { defineConfig } from 'vitest/config'

const path = (relative: string): string => fileURLToPath(new URL(relative, import.meta.url))

const resolve = {
  alias: {
    // The registry's name for the button. More specific, so it comes before `@`.
    '@/registry/new-york-v4/ui/button': path('./src/components/ui/button'),
    '@': path('./src'),
  },
}

// A new object for every project: Vitest writes each project's name into its browser instances.
const browser = () => ({
  enabled: true,
  headless: true,
  provider: playwright(),
  instances: [{ browser: 'chromium' as const }],
  viewport: { width: 1280, height: 800 },
  screenshotFailures: false,
})

const dependencies = [
  'react',
  'react-dom',
  'react-dom/client',
  'react-dom/server',
  'radix-ui',
  'lucide-react',
  'class-variance-authority',
  'cn',
  'clsx',
  'tailwind-merge',
]

// The linked conformance suite lives outside this package, so Vite needs permission to serve it.
const server = {
  fs: {
    allow: [
      searchForWorkspaceRoot(process.cwd()),
      fileURLToPath(new URL('../../conformance', import.meta.url)),
    ],
  },
}

/** A run of the conformance suite (src/conformance). */
const conformanceProject = (name: string, file: string) => ({
  plugins: [react(), tailwindcss()],
  resolve,
  server,
  // The suite brings its own axe-core.
  optimizeDeps: { include: [...dependencies, '@form-container-spec/conformance > axe-core'] },
  test: { name, include: [`tests/conformance/${file}`], browser: browser() },
})

export default defineConfig({
  test: {
    projects: [
      {
        // The React plugin lets the server-rendering test import components.
        plugins: [react()],
        resolve,
        test: { name: 'unit', environment: 'node', include: ['tests/unit/**/*.test.{ts,tsx}'] },
      },
      {
        plugins: [react(), tailwindcss()],
        resolve,
        optimizeDeps: { include: [...dependencies, 'axe-core'] },
        test: {
          name: 'browser',
          include: ['tests/component/**/*.test.tsx'],
          setupFiles: ['tests/component/setup.ts'],
          browser: browser(),
        },
      },
      conformanceProject('conformance', 'must.test.ts'),
      // Opt-in, so that advisory results never fail `pnpm test`.
      ...(process.env.FCS_ADVISORY === '1'
        ? [conformanceProject('conformance-advisory', 'should.test.ts')]
        : []),
    ],
  },
})
