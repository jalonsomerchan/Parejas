import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
export default defineConfig(({ mode }) => ({
  base: '/',
  build: { outDir: mode === 'pages' ? 'dist-pages' : 'dist' },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      manifest: {
        lang: 'es',
        name: 'Parejas',
        short_name: 'Parejas',
        theme_color: '#062e30',
        background_color: '#062e30',
        display: 'standalone',
        icons: [192, 512].map((n) => ({
          src: './' + n + '.png',
          sizes: n + 'x' + n,
          type: 'image/png',
        })),
      },
      workbox: {
        globPatterns: ['**/*.{html,js,css,svg,png,woff2}'],
        cleanupOutdatedCaches: true,
        // Precache a complete build and activate only after its download.
        skipWaiting: true,
        clientsClaim: true,
      },
    }),
  ],
}))
