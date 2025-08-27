import { defineNuxtConfig } from 'nuxt/config'
// Added explicit import to fix TS2304 error
// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  ssr: false, // Disable SSR to avoid browser-only errors from dependencies

  // Pass shadcn-nuxt options as array entry per Nuxt module convention
  modules: [
    '@nuxtjs/tailwindcss',
    ['shadcn-nuxt', {
      prefix: '',
      componentDir: 'app/components/ui'
    }]
  ],

  css: [
    '~/app/assets/css/tailwinds.css',
  ],

  // Removed invalid top-level shadcn property; now passed as module options above
})