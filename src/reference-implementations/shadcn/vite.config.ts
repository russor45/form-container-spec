import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const resolvePath = (path: string): string => fileURLToPath(new URL(path, import.meta.url))

export default defineConfig({
  root: resolvePath('./playground'),
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      // The registry's name for the button. More specific, so it comes before `@`.
      '@/registry/new-york-v4/ui/button': resolvePath('./src/components/ui/button'),
      '@': resolvePath('./src'),
    },
  },
})
