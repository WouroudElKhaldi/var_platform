import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { useSession, authClient } from '@/lib/auth-client'
import { LOCALE_STORAGE_KEY } from '@/i18n'

export function LanguageToggle() {
  const { t, i18n } = useTranslation()
  const { data: session } = useSession()

  function toggle() {
    const next = i18n.language === 'ar' ? 'en' : 'ar'
    localStorage.setItem(LOCALE_STORAGE_KEY, next)
    void i18n.changeLanguage(next)
    // Logged-in: the preference follows the account (Better Auth's
    // additionalFields), not just this browser. Logged-out: localStorage only.
    if (session?.user) {
      // authClient isn't generic over our server's additionalFields (api/web
      // aren't a shared TS workspace) — the payload is accepted at runtime
      // (Better Auth widens to Record<string, any>) but needs a manual type
      // here rather than fighting the literal excess-property check.
      const payload: Record<string, unknown> = { localePreference: next }
      void authClient.updateUser(payload)
    }
  }

  return (
    <Button variant="outline" size="sm" onClick={toggle}>
      {t('language.switchTo')}
    </Button>
  )
}
