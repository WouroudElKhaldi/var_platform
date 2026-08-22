import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { ShieldOff } from 'lucide-react'
import { useAccess } from '@/lib/access'
import { EmptyState } from '@/components/composite/EmptyState'
import { Button } from '@/components/ui/button'

interface RequireAreaAccessProps {
  area: string
  /** 'edit' for pages that only make sense with write access. */
  level?: 'view' | 'edit'
  children: ReactNode
}

/**
 * Route-level access gate.
 *
 * The sidebar already hides what a user can't reach, but hiding a link isn't a
 * gate — the URL can still be typed, bookmarked, or shared. This is the
 * client-side stop for that, and the API is the real one behind it: every
 * request the page makes is checked again server-side, so even bypassing this
 * yields a screen full of 403s rather than data.
 *
 * Shows an explanation rather than redirecting: silently bouncing someone to
 * the dashboard home makes a permissions problem look like a broken link, and
 * they can't tell an admin what to grant them.
 */
export function RequireAreaAccess({ area, level = 'view', children }: RequireAreaAccessProps) {
  const { can, isPending } = useAccess()
  const { t } = useTranslation('admin')

  // Don't flash "no access" while the grants are still loading.
  if (isPending) return null

  if (!can(area, level)) {
    return (
      <div className="mx-auto max-w-lg py-16">
        <EmptyState
          icon={ShieldOff}
          title={t('access.deniedTitle', 'You do not have access to this page')}
          description={t(
            'access.deniedDescription',
            'Ask an administrator to grant your role access to this section.',
          )}
        />
        <div className="mt-6 flex justify-center">
          <Button asChild variant="outline">
            <Link to="/dashboard">{t('access.backToDashboard', 'Back to dashboard')}</Link>
          </Button>
        </div>
      </div>
    )
  }

  return <>{children}</>
}
