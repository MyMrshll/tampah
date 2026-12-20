import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false, // pendaftaran manual di src/perbarui.ts
      workbox: { skipWaiting: true, clientsClaim: true, cleanupOutdatedCaches: true },
      manifest: {
        name: 'Tampah — POS Kedai Sayur',
        short_name: 'Tampah',
        description: 'Harga pagi, kasir rapi.',
        theme_color: '#14532D',
        background_color: '#FAF7F0',
        display: 'standalone',
        icons: [
          { src: '/icon-192-v2.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512-v2.png', sizes: '512x512', type: 'image/png' },
          { src: '/icon-maskable-512-v2.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' },
        ],
      },
    }),
  ],
});
