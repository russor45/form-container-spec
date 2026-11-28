import { defineNuxtConfig } from 'nuxt/config'
// Added explicit import to fix TS2304 error
// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  future: {
    compatibilityVersion: 4,
  },
  components: [
    { path: '~/app/components', pathPrefix: false }
  ],
  ssr: false, // Disable SSR to avoid browser-only errors from dependencies

  // Pass shadcn-nuxt options as array entry per Nuxt module convention
  modules: [
    [
      'shadcn-nuxt',
      {
        prefix: 'Ui',
        componentDir: 'app/components/ui',
      }
    ],
    '@nuxtjs/tailwindcss'
  ],

   css: [
    '@/assets/css/nature.css',
    '@/assets/css/tailwind.css'
  ],
  // @ts-expect-error: No types for shadcn property
  // shadcn config now passed as module options above
  // shadcn config handled by shadcn-nuxt module options if needed
  runtimeConfig: {
    session: {
      maxAge: 60 * 10000, // 10000 minutes
    },
  },

  // Removed invalid top-level shadcn property; now passed as module options above
})