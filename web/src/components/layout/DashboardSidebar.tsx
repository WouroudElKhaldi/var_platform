import { useTranslation } from 'react-i18next'
import { NavLink } from 'react-router-dom'
import { useCurrentUser } from '@/features/auth/hooks/useCurrentUser'
import { dashboardNavGroups } from './nav-config'
import logoWhiteAr from '@/assets/brand/logo-ar-white.png'

export function DashboardSidebar() {
  const { t } = useTranslation(['nav'])
  const { primaryRoleName } = useCurrentUser()

  return (
    <div className="flex h-full w-64 shrink-0 flex-col overflow-y-auto bg-sidebar text-sidebar-foreground">
      <div className="flex flex-col items-center px-5 pt-5 pb-3">
        <img src={logoWhiteAr} alt="VAR" className="h-7 w-auto self-start" />
        <div className="mt-3 h-px w-8 self-start bg-sidebar-primary/60" />
      </div>
      <nav aria-label={t('nav.primaryNavigation')} className="flex-1 space-y-6 px-3 pb-6">
        {dashboardNavGroups.map((group) => {
          const items = group.items.filter((item) => !item.roles || !primaryRoleName || item.roles.includes(primaryRoleName))
          if (items.length === 0) return null
          return (
            <div key={group.titleKey}>
              <p className="px-3 pb-2 text-xs font-medium uppercase tracking-wide text-sidebar-foreground/60">
                {t(group.titleKey)}
              </p>
              <div className="space-y-1">
                {items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/dashboard'}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-md border-s-2 px-3 py-2 text-sm transition-colors ${
                        isActive
                          ? 'border-s-sidebar-primary bg-sidebar-accent text-sidebar-accent-foreground'
                          : 'border-s-transparent text-sidebar-foreground/80 hover:bg-sidebar-accent/60'
                      }`
                    }
                  >
                    {item.icon && <item.icon className="size-4 shrink-0" />}
                    {t(item.labelKey)}
                  </NavLink>
                ))}
              </div>
            </div>
          )
        })}
      </nav>
    </div>
  )
}
