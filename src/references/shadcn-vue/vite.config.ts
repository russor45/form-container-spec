import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig, type UserConfig } from 'vite'

const resolvePath = (path: string): string => fileURLToPath(new URL(path, import.meta.url))

const EXTERNAL = ['vue', 'reka-ui', '@lucide/vue', 'class-variance-authority', 'clsx', 'tailwind-merge']

export default defineConfig(({ mode }): UserConfig => {
  const resolve = { alias: { '@': resolvePath('./src') } }

  if (mode === 'lib') {
    return {
      plugins: [vue()],
      resolve,
      build: {
        lib: { entry: resolvePath('./src/index.ts'), formats: ['es'], fileName: 'index' },
        rollupOptions: { external: EXTERNAL },
      },
    }
  }

  return {
    root: resolvePath('./playground'),
    plugins: [vue(), tailwindcss()],
    resolve,
  }
})
