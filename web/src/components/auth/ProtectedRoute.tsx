import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useSession } from '@/lib/auth-client'
import { PageLoadingSkeleton } from '@/components/composite/skeletons'

// Temporary, demo-only bypass — set only by scripts/demo.ps1 via a
// VITE_DEMO_MODE=true shell env var, never committed anywhere as a default.
// Lets a client preview /my-account, /my-reports, /submit-claim, and the
// dashboard without logging in. Every normal `npm run dev` or production
// build has this unset, so the real gate applies as usual.
const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true'

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { data: session, isPending } = useSession()
  const location = useLocation()

  if (DEMO_MODE) {
    return <>{children}</>
  }

  if (isPending) {
    return <PageLoadingSkeleton />
  }

  if (!session?.user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  return <>{children}</>
}
