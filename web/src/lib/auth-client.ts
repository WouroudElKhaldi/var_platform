import { createAuthClient } from 'better-auth/react'

// Same-origin: Vite's dev proxy and Nginx's production proxy both forward
// /api/* to the api service (see vite.config.ts, nginx.conf), so the browser
// never talks cross-origin to the API — no baseURL override needed.
export const authClient = createAuthClient({
  basePath: '/api/auth',
})

export const { useSession, signIn, signUp, signOut, requestPasswordReset, resetPassword } = authClient
