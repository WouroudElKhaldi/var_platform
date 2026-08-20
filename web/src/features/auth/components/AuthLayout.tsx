import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { ShieldCheck, FileCheck2, ListChecks } from 'lucide-react'
import { LanguageToggle } from '@/components/LanguageToggle'
import { ThemeToggle } from '@/components/ThemeToggle'
import logoNavy from '@/assets/brand/logo-en-navy.png'
import logoNavyAr from '@/assets/brand/logo-ar-navy.png'
import logoWhiteAr from '@/assets/brand/logo-ar-white.png'
import logoWhiteEn from '@/assets/brand/logo-en-white.png'

const trustPoints = [
  { icon: ShieldCheck, key: 'layout.point1' },
  { icon: FileCheck2, key: 'layout.point2' },
  { icon: ListChecks, key: 'layout.point3' },
] as const

// Auth pages are conversion-critical per the motion spec — no floating
// icons, no spring bounces, no staggered field reveal. The branded
// split-screen is a *design* choice (layout, color, typography), not a
// motion one; this component carries none of its own animation.
export function AuthLayout({ children }: { children: ReactNode }) {
  const { t, i18n } = useTranslation(['auth', 'common'])
  const isAr = i18n.language === 'ar'
  const logo = isAr ? logoWhiteAr : logoWhiteEn
  const compactLogo = isAr ? logoNavyAr : logoNavy

  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-sidebar lg:flex lg:flex-col lg:p-10">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '22px 22px' }}
        />
        <div className="pointer-events-none absolute -inset-e-20 top-1/3 size-80 rounded-full bg-accent/15 blur-3xl" aria-hidden />

        <Link to="/" className="relative z-10">
          <img src={logo} alt="VAR" className="h-20 w-auto" />
        </Link>

        <div className="relative z-10 flex flex-1 items-center">
          <div className="max-w-md space-y-6">
            <div className="space-y-3">
              <div className="h-px w-12 bg-accent" />
              <p className="font-heading text-3xl leading-snug text-sidebar-foreground">{t('layout.title', { ns: 'auth' })}</p>
              <p className="text-sidebar-foreground/70">{t('layout.subtitle', { ns: 'auth' })}</p>
            </div>
            <ul className="space-y-3 border-t border-sidebar-border pt-5">
              {trustPoints.map(({ icon: Icon, key }) => (
                <li key={key} className="flex items-center gap-3 text-sm text-sidebar-foreground/80">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent">
                    <Icon className="size-3.5" />
                  </span>
                  {t(key, { ns: 'auth' })}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="relative flex flex-col p-6">
        <div className="flex items-center justify-between">
          <Link to="/" className="lg:hidden">
            <img src={compactLogo} alt="VAR" className="h-8 w-auto" />
          </Link>
          <div className="ms-auto flex items-center gap-1">
            <ThemeToggle />
            <LanguageToggle />
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center">
          <div className="w-full max-w-sm">{children}</div>
        </div>
      </div>
    </div>
  )
}
