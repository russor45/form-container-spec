import { playwright } from '@vitest/browser-playwright'
import type { BrowserCommand } from 'vitest/node'
import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config.ts'

/** Emulates `prefers-reduced-motion` in the test page. */
const setReducedMotion: BrowserCommand<[reduce: boolean]> = async (context, reduce) => {
  await (context as unknown as { page: import('playwright').Page }).page.emulateMedia({
    reducedMotion: reduce ? 'reduce' : 'no-preference',
  })
}

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      include: ['tests/**/*.test.ts'],
      // Lessons press real keys and read focus; parallel files would steal focus from each other.
      fileParallelism: false,
      browser: {
        enabled: true,
        headless: true,
        provider: playwright(),
        instances: [{ browser: 'chromium' }],
        viewport: { width: 1280, height: 800 },
        commands: { setReducedMotion },
      },
    },
  }),
)
