import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

const resolvePath = (path: string): string => fileURLToPath(new URL(path, import.meta.url))

export default defineConfig({
  root: resolvePath('./playground'),
  plugins: [vue(), tailwindcss()],
  resolve: { alias: { '@': resolvePath('./src') } },
})
