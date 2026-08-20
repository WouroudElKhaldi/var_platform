import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ChevronRight, Menu } from 'lucide-react'
import { signOut } from '@/lib/auth-client'
import { useCurrentUser } from '@/features/auth/hooks/useCurrentUser'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { LanguageToggle } from '@/components/LanguageToggle'
import { ThemeToggle } from '@/components/ThemeToggle'
import { DashboardSidebar } from './DashboardSidebar'
import { dashboardNavGroups } from './nav-config'

// Flat lookup built once from the same nav config the sidebar renders from,
// so the breadcrumb can never drift out of sync with the actual nav labels.
const routeLabelKeys = new Map(dashboardNavGroups.flatMap((g) => g.items.map((item) => [item.to, item.labelKey])))

export function DashboardTopbar() {
  const { t, i18n } = useTranslation(['nav', 'auth'])
  const navigate = useNavigate()
  const location = useLocation()
  const { user, primaryRoleName } = useCurrentUser()
  const [mobileOpen, setMobileOpen] = useState(false)

  const initials = user?.name?.slice(0, 2)?.toUpperCase() ?? '?'

  const sectionLabelKey = useMemo(() => {
    if (routeLabelKeys.has(location.pathname)) return routeLabelKeys.get(location.pathname)
    // Longest-prefix match, so a detail route like /dashboard/fact-checks/:id
    // still resolves to the "All fact-checks" breadcrumb.
    const match = [...routeLabelKeys.keys()]
      .filter((to) => to !== '/dashboard' && location.pathname.startsWith(to))
      .sort((a, b) => b.length - a.length)[0]
    return match ? routeLabelKeys.get(match) : undefined
  }, [location.pathname])

  async function handleSignOut() {
    await signOut()
    navigate('/login', { replace: true })
  }

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-border bg-background px-4">
      <div className="flex items-center gap-2">
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="md:hidden" aria-label={t('nav.openMenu')}>
              <Menu className="size-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side={i18n.language === 'ar' ? 'right' : 'left'} className="w-64 p-0">
            <SheetTitle className="sr-only">{t('nav.mobileMenuTitle')}</SheetTitle>
            <DashboardSidebar />
          </SheetContent>
        </Sheet>
        <div className="hidden items-center gap-1.5 text-sm sm:flex">
          <span className="font-heading text-foreground">{t('nav.dashboardHome')}</span>
          {sectionLabelKey && sectionLabelKey !== 'nav.dashboardHome' && (
            <>
              <ChevronRight className="size-3.5 text-muted-foreground rtl:rotate-180" />
              <span className="text-muted-foreground">{t(sectionLabelKey)}</span>
            </>
          )}
        </div>
        {primaryRoleName && <Badge variant="secondary">{primaryRoleName}</Badge>}
      </div>

      <div className="flex items-center gap-3">
        <ThemeToggle />
        <LanguageToggle />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="rounded-full" aria-label={t('nav.accountMenu')}>
              <Avatar className="size-8">
                <AvatarFallback>{initials}</AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem asChild>
              <Link to="/dashboard/my-profile">{t('nav.myProfile')}</Link>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleSignOut}>{t('signOut', { ns: 'auth' })}</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
