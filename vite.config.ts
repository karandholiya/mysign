import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

/**
 * The privacy promise, enforced by the browser: the page may only talk to its
 * own origin. This also blocks the usage metrics that MediaPipe sends to Google.
 */
function contentSecurityPolicy(): Plugin {
  return {
    name: 'mysign-csp',
    transformIndexHtml(_html, context) {
      // Vite's dev server needs one inline script; the built app needs none.
      const inline = context.server ? " 'unsafe-inline'" : ''
      const policy = [
        "default-src 'self'",
        `script-src 'self' 'wasm-unsafe-eval'${inline}`,
        "worker-src 'self' blob:",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob:",
        "media-src 'self' blob:",
        "connect-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'none'",
      ].join('; ')
      return [
        {
          tag: 'meta',
          attrs: { 'http-equiv': 'Content-Security-Policy', content: policy },
          injectTo: 'head-prepend',
        },
      ]
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [
    react(),
    contentSecurityPolicy(),
    VitePWA({
      // A new version waits until the app is closed, so it never interrupts a conversation.
      registerType: 'prompt',
      injectRegister: 'script-defer',
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,wasm,task,tflite,mysign,txt}'],
        maximumFileSizeToCacheInBytes: 20 * 1024 * 1024,
      },
      manifest: {
        name: 'MySign',
        short_name: 'MySign',
        description: 'Sign to the camera. MySign shows the word and says it out loud.',
        theme_color: '#3a1140',
        background_color: '#fff9ef',
        display: 'standalone',
        start_url: './',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  worker: { format: 'es' },
  test: { include: ['{src,research}/**/*.test.ts'], testTimeout: 30_000 },
})
