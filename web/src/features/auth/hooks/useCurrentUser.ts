import { useQuery } from '@tanstack/react-query'
import { useSession } from '@/lib/auth-client'

interface MeResponse {
  id: string
  name: string
  email: string
  roles: { id: string; name: string }[]
}

async function fetchMe(): Promise<MeResponse> {
  const res = await fetch('/api/v1/me')
  if (!res.ok) throw new Error('Failed to fetch current user')
  return res.json()
}

// Real session (Better Auth) + real role assignment (GET /api/v1/me) — this is
// the "who's logged in, what's their role" seam Phase 4's permission system
// plugs into later. Nothing here enforces permissions server-side yet; this is
// UI differentiation only, see the plan's "What's explicitly deferred" note.
export function useCurrentUser() {
  const { data: session, isPending: sessionPending } = useSession()
  const meQuery = useQuery({
    queryKey: ['me', session?.user?.id],
    queryFn: fetchMe,
    enabled: !!session?.user,
  })

  return {
    isAuthenticated: !!session?.user,
    isLoading: sessionPending || (!!session?.user && meQuery.isPending),
    user: session?.user,
    roles: meQuery.data?.roles ?? [],
    primaryRoleName: meQuery.data?.roles[0]?.name,
  }
}
