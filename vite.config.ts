import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 900 },
  plugins: [
    preact(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['icon-180.png', 'favicon.svg', 'ex/Dumbbell_Shoulder_Press-0.webp', 'ex/Trail_Running_Walking-0.webp', 'ex/Cat_Stretch-0.webp'],
      manifest: {
        name: 'Questfit',
        short_name: 'Questfit',
        description: 'Daily training quests built from your body and schedule.',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#120F24',
        theme_color: '#120F24',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // App shell + exercise data are precached. Exercise photos (~15 MB) are not:
        // the app caches the ones in your plan right after it's generated.
        globPatterns: ['**/*.{js,css,html,woff2,png,svg}'],
        globIgnores: ['ex/**'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.includes('/ex/') && url.pathname.endsWith('.webp'),
            handler: 'CacheFirst',
            options: { cacheName: 'ex-img' },
          },
        ],
      },
    }),
  ],
});
