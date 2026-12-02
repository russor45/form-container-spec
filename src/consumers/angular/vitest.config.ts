import { realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import angular from '@analogjs/vite-plugin-angular'
import { playwright } from '@vitest/browser-playwright'
import { defineConfig } from 'vitest/config'

const root = realpathSync.native(fileURLToPath(new URL('.', import.meta.url))).replaceAll('\\', '/')
const resolve = { alias: { '@': `${root}/src` } }

export default defineConfig({
  test: {
    projects: [
      {
        resolve,
        test: { name: 'unit', environment: 'node', include: ['tests/unit/**/*.test.ts'] },
      },
      {
        // Ahead-of-time compilation, as a production build does it.
        plugins: [angular({ tsconfig: `${root}/tsconfig.json`, jit: false, workspaceRoot: root })],
        resolve,
        optimizeDeps: {
          include: [
            '@angular/common', '@angular/compiler', '@angular/core', '@angular/platform-browser', 'axe-core',
          ],
        },
        test: {
          name: 'browser',
          include: ['tests/component/**/*.test.ts'],
          setupFiles: ['tests/component/setup.ts'],
          // The tests share one viewport, which some of them resize.
          fileParallelism: false,
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: 'chromium' }],
            viewport: { width: 1280, height: 800 },
            screenshotFailures: false,
          },
        },
      },
    ],
  },
})
