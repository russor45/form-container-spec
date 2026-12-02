import { realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import angular from '@analogjs/vite-plugin-angular'
import { defineConfig } from 'vite'

// The compiler matches files by path, so a differently cased drive letter must be normalised.
const path = (relative: string): string =>
  realpathSync.native(fileURLToPath(new URL(relative, import.meta.url))).replaceAll('\\', '/')

const root = path('.')
const packageRoot = path('..')

export default defineConfig({
  root,
  // `liveReload: false` inlines component styles; the live-reload path loads them from a `file:` URL.
  plugins: [angular({ tsconfig: `${root}/tsconfig.json`, jit: false, workspaceRoot: packageRoot, liveReload: false })],
  server: { fs: { allow: [packageRoot] } },
})
