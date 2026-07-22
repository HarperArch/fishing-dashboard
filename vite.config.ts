import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  server: {
    // `vercel dev` doesn't serve Vite's own dev-server endpoints reliably
    // alongside the SPA-fallback rewrite in vercel.json (needed for
    // production routing), so run plain `vite dev` for the app and proxy
    // just /api to a `vercel dev` instance (see README) for local API testing.
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.png', 'apple-touch-icon.png'],
      manifest: {
        name: "Shel's Fishing Dashboard",
        short_name: 'Fishing',
        description: 'Daily saltwater & intercoastal fishing conditions, spots, regs, and catch log for Florida.',
        theme_color: '#0b3d4c',
        background_color: '#062028',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        scope: '/',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Take over immediately on update instead of waiting for every open
        // tab to close — otherwise a shipped fix silently doesn't take
        // effect until the user fully quits and reopens the app.
        skipWaiting: true,
        clientsClaim: true,
        globPatterns: ['**/*.{js,css,html,png,svg,ico,woff2}'],
        // Live conditions/tide/reg data must stay live — never serve stale API
        // responses from cache while offline-first caches the app shell.
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/api/'),
            handler: 'NetworkOnly',
          },
          {
            urlPattern: ({ url }) =>
              url.hostname.includes('noaa.gov') ||
              url.hostname.includes('open-meteo.com') ||
              url.hostname.includes('sunrise-sunset.org'),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'live-conditions-cache',
              expiration: { maxEntries: 50, maxAgeSeconds: 60 * 30 },
              networkTimeoutSeconds: 8,
            },
          },
        ],
      },
      devOptions: {
        enabled: true,
      },
    }),
  ],
})
