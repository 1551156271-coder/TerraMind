import { VitePWA } from 'vite-plugin-pwa'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
const localServer = { host: '127.0.0.1', port: 4173, strictPort: true }

export default defineConfig({
  server: localServer,
  preview: localServer,
  plugins: [
    react(), tailwindcss(),
    VitePWA({
      injectRegister: false,
      manifest: {
        name: 'TerraMind · 世界地理学习',
        short_name: 'TerraMind',
        lang: 'zh-CN',
        display: 'standalone',
        theme_color: '#168b78',
        background_color: '#f7f8f6',
        start_url: './',
        scope: './',
        icons: [
          { src: 'terramind-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'terramind-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'terramind-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        skipWaiting: true,
        clientsClaim: true,
        globPatterns: ['**/*.{html,js,css,webp,png,webmanifest}', 'terramind.svg'],
        cleanupOutdatedCaches: true,
        navigateFallbackDenylist: [/^\/api\//],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
  },
})
