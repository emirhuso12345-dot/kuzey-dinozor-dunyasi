import fs from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const realRoot = fs.realpathSync(process.cwd());

export default defineConfig({
  root: realRoot,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.png', 'icons/icon-192.png', 'icons/icon-512.png'],
      manifest: {
        name: "Kuzey'in Dinozor Dünyası",
        short_name: 'Kuzey Dino',
        description: 'Kuzey için güvenli, reklamsız, çevrimdışı dinozor oyunları ve çizgi filmleri',
        theme_color: '#34a853',
        background_color: '#e8f7e4',
        display: 'standalone',
        orientation: 'any',
        lang: 'tr',
        start_url: '/',
        icons: [
          {
            src: '/icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any maskable'
          },
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ]
      },
      workbox: {
        maximumFileSizeToCacheInBytes: 30 * 1024 * 1024,
        globPatterns: ['**/*.{js,css,html,png,jpg,jpeg,webp,svg,mp3,wav,ogg}'],
        runtimeCaching: [
          {
            urlPattern: /\.mp4$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'kuzey-dino-videos-v1',
              rangeRequests: true,
              expiration: {
                maxEntries: 20,
                maxAgeSeconds: 60 * 60 * 24 * 90
              }
            }
          }
        ]
      }
    })
  ],
  server: {
    host: '127.0.0.1',
    port: 5173
  },
  preview: {
    host: '127.0.0.1',
    port: 4173
  }
});
