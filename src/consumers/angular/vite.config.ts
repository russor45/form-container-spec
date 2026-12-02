import { realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import angular from '@analogjs/vite-plugin-angular'
import { defineConfig } from 'vite'

// The compiler matches files by path, so a differently cased drive letter must be normalised.
const root = realpathSync.native(fileURLToPath(new URL('.', import.meta.url))).replaceAll('\\', '/')

export default defineConfig({
  root,
  resolve: { alias: { '@': `${root}/src` } },
  // `liveReload: false` inlines component styles; the live-reload path loads them from a `file:` URL.
  plugins: [angular({ tsconfig: `${root}/tsconfig.json`, jit: false, workspaceRoot: root, liveReload: false })],
})
