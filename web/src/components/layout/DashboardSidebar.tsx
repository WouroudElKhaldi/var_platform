import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { NavLink, useLocation } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import { useAccess } from '@/lib/access'
import { dashboardNavGroups } from './nav-config'
import logoWhiteAr from '@/assets/brand/logo-ar-white.png'

const STORAGE_KEY = 'var:dashboard:collapsed-nav-groups'

// 34 links across 7 groups were previously rendered fully expanded into a
// fixed-height column with no collapse and no memory, so reaching Settings
// meant scrolling past six groups every session. Groups now collapse and the
// choice persists — the group containing the current route always opens
// regardless, so navigating never leaves you looking at a collapsed sidebar
// with no visible active item.
function readCollapsed(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as string[]) : []
  } catch {
    // Private-mode/quota failures shouldn't take the sidebar down with them.
    return []
  }
}

export function DashboardSidebar() {
  const { t } = useTranslation(['nav'])
  const { can } = useAccess()
  const location = useLocation()
  const [collapsed, setCollapsed] = useState<string[]>(readCollapsed)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(collapsed))
    } catch {
      /* non-fatal */
    }
  }, [collapsed])

  const toggle = useCallback((key: string) => {
    setCollapsed((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]))
  }, [])

  return (
    <div className="surface-dots surface-dots-sm surface-dots-faint flex h-full w-64 shrink-0 flex-col overflow-y-auto bg-sidebar text-sidebar-foreground">
      <div className="relative z-10 flex flex-col items-start px-5 pt-5 pb-4">
        <img src={logoWhiteAr} alt="VAR" className="h-7 w-auto" />
        <div className="mt-3 h-0.5 w-8 rounded-full bg-linear-to-r from-sidebar-primary to-transparent rtl:bg-linear-to-l" />
      </div>

      <nav aria-label={t('nav.primaryNavigation')} className="relative z-10 flex-1 space-y-1 px-3 pb-6">
        {dashboardNavGroups.map((group) => {
          // Hidden purely for tidiness — every one of these pages is gated again
          // by the route guard and by the API. An item the caller can't use is
          // noise, not a security boundary.
          const items = group.items.filter((item) => can(item.area))
          if (items.length === 0) return null

          // A group holding the active route stays open no matter what's stored.
          const holdsActiveRoute = items.some(
            (item) => item.to === '/dashboard' ? location.pathname === '/dashboard' : location.pathname.startsWith(item.to),
          )
          const isOpen = holdsActiveRoute || !collapsed.includes(group.titleKey)

          return (
            <div key={group.titleKey} className="pb-1.5">
              <button
                type="button"
                onClick={() => toggle(group.titleKey)}
                aria-expanded={isOpen}
                className="flex w-full items-center justify-between rounded-md px-3 py-1.5 text-xs font-medium tracking-wide text-sidebar-foreground/55 uppercase transition-colors hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring/60 focus-visible:outline-none"
              >
                {t(group.titleKey)}
                <ChevronDown
                  aria-hidden
                  className={`size-3.5 transition-transform duration-300 ${isOpen ? '' : '-rotate-90 rtl:rotate-90'}`}
                />
              </button>

              {/* grid-template-rows animation collapses to zero height without
                  needing a measured pixel height, so it works for any group size. */}
              <div
                className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                  isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                }`}
              >
                <div className="overflow-hidden">
                  <div className="space-y-0.5 pt-1">
                    {items.map((item) => (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.to === '/dashboard'}
                        tabIndex={isOpen ? undefined : -1}
                        className={({ isActive }) =>
                          `group relative flex items-center gap-2.5 overflow-hidden rounded-md px-3 py-2 text-sm transition-all duration-200 ${
                            isActive
                              ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground'
                              : 'text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground'
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            {/* Gold rail on the reading edge marks the active
                                item; on hover it grows in at half strength as a
                                preview of where you're about to land. */}
                            <span
                              aria-hidden
                              className={`absolute inset-y-1 start-0 w-0.5 rounded-full bg-sidebar-primary transition-all duration-200 ${
                                isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-50'
                              }`}
                            />
                            {item.icon && (
                              <item.icon
                                className={`size-4 shrink-0 transition-colors ${
                                  isActive ? 'text-sidebar-primary' : 'text-sidebar-foreground/60 group-hover:text-sidebar-primary'
                                }`}
                              />
                            )}
                            <span className="truncate">{t(item.labelKey)}</span>
                          </>
                        )}
                      </NavLink>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </nav>
    </div>
  )
}
