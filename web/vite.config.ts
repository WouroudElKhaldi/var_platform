import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { devDataApi } from './vite-plugins/dev-data-api.ts'

// DEMO_TUNNEL is a plain shell env var (not VITE_-prefixed, so it's never
// bundled into client code — this block only affects how the dev SERVER
// itself binds/accepts connections). Only set by scripts/demo.ps1, for
// temporarily exposing this dev server through a tunnel to show a client
// preview. Unset (the default for every normal `npm run dev`), Vite keeps
// its standard host-checking behavior — this never weakens the production
// build (`vite build`) or nginx.conf, which don't read `server.*` at all.
const isTunnelDemo = process.env.DEMO_TUNNEL === '1'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), devDataApi()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  // `vite preview` has its own allowlist — server.allowedHosts does not apply to
  // it. Same DEMO_TUNNEL gate, so a normal `vite preview` is unaffected. This
  // serves the built bundle (fast, no HMR) alongside the dev server, for showing
  // a client the site without waiting on the dev server's module streaming.
  preview: {
    ...(isTunnelDemo && {
      host: true,
      allowedHosts: ['.trycloudflare.com', '.ngrok-free.app', '.ngrok-free.dev', '.ngrok.io'],
    }),
  },
  server: {
    ...(isTunnelDemo && {
      host: true,
      // Cloudflare's/ngrok's quick-tunnel modes hand out a random subdomain
      // per run, so a fixed hostname can't be listed in advance — this
      // matches Vite's documented suffix-wildcard form for exactly that case.
      allowedHosts: ['.trycloudflare.com', '.ngrok-free.app', '.ngrok-free.dev', '.ngrok.io'],
    }),
    proxy: {
      '/api': {
        target: process.env.API_URL ?? 'http://localhost:3000',
        changeOrigin: true,
      },
      // Socket.IO's transport path — used by the live news ticker
      // (io('/news-ticker') connects here, namespace-routed on top).
      '/socket.io': {
        target: process.env.API_URL ?? 'http://localhost:3000',
        changeOrigin: true,
        ws: true,
      },
    },
  },
})
