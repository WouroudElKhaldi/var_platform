import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ChevronRight, Menu, Search } from 'lucide-react'
import { SearchCommand } from '@/components/SearchCommand'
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
  // The command palette existed only on the public header, where it matters
  // least. Staff navigating 34 dashboard routes get it here too, same Cmd/Ctrl+K.
  const [searchOpen, setSearchOpen] = useState(false)

  const initials = user?.name?.slice(0, 2)?.toUpperCase() ?? '?'

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setSearchOpen(true)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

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

      <div className="flex items-center gap-2 sm:gap-3">
        {/* Reads as a search field rather than an icon button, so the shortcut
            is discoverable without having to already know it exists. */}
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="group hidden items-center gap-2 rounded-lg border border-border bg-muted/40 py-1.5 ps-2.5 pe-2 text-sm text-muted-foreground transition-colors hover:border-accent/40 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none sm:flex"
        >
          <Search aria-hidden className="size-3.5 transition-colors group-hover:text-accent-text" />
          <span className="pe-6">{t('nav.search')}</span>
          <kbd className="rounded border border-border bg-background px-1.5 py-0.5 font-sans text-[10px] text-muted-foreground">
            ⌘K
          </kbd>
        </button>
        <Button
          variant="ghost"
          size="icon"
          className="sm:hidden"
          onClick={() => setSearchOpen(true)}
          aria-label={t('nav.search')}
        >
          <Search className="size-4" />
        </Button>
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

      <SearchCommand open={searchOpen} onOpenChange={setSearchOpen} />
    </header>
  )
}
