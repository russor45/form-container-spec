import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'
import { defineConfig, searchForWorkspaceRoot } from 'vite'

const engine = fileURLToPath(new URL('../reference-implementations/lit', import.meta.url))

export default defineConfig({
  base: './',
  plugins: [tailwindcss()],
  // The Lit package ships TypeScript source and has its own node_modules: one copy of Lit only.
  resolve: { dedupe: ['lit'] },
  server: { fs: { allow: [searchForWorkspaceRoot(process.cwd()), engine] } },
  optimizeDeps: { include: ['lit', 'lit/directives/keyed.js', 'axe-core', 'shiki'] },
})
