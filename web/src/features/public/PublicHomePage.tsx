import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { HealthStatus } from '@/features/health/HealthStatus'
import { LanguageToggle } from '@/components/LanguageToggle'
import logoNavy from '@/assets/brand/logo-ar-navy.png'
import logoNavyEn from '@/assets/brand/logo-en-navy.png'

export function PublicHomePage() {
  const { t, i18n } = useTranslation()
  const logo = i18n.language === 'ar' ? logoNavy : logoNavyEn

  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 p-8 text-center">
      <img src={logo} alt="VAR" className="h-16 w-auto" />
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold text-primary">{t('placeholder.public.title')}</h1>
        <p className="text-muted-foreground">{t('placeholder.public.body')}</p>
      </div>
      <HealthStatus />
      <div className="flex items-center gap-4 pt-4">
        <LanguageToggle />
        <Link to="/dashboard" className="text-sm text-accent-text underline underline-offset-4">
          /dashboard →
        </Link>
      </div>
    </main>
  )
}
