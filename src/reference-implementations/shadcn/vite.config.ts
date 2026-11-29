import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const resolvePath = (path: string): string => fileURLToPath(new URL(path, import.meta.url))

export default defineConfig({
  root: resolvePath('./playground'),
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': resolvePath('./src') } },
})
