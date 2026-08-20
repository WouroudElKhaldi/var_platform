import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useSession } from '@/lib/auth-client'
import { useTheme } from '@/lib/theme'
import { LOCALE_STORAGE_KEY } from '@/i18n'

interface UserPreferenceFields {
  localePreference?: string
  themePreference?: 'light' | 'dark' | 'system'
}

// Not our own auth type generic (api/web aren't a shared TS workspace), so
// Better Auth's additionalFields aren't inferred on session.user — cast at
// this one boundary instead of threading `any` further into the app.
function getPreferenceFields(user: unknown): UserPreferenceFields {
  return (user ?? {}) as UserPreferenceFields
}

// Applies a just-logged-in user's saved language/theme (from their account)
// on top of whatever this browser had locally — runs once per session.
// Renders nothing.
export function PreferenceHydrator() {
  const { data: session } = useSession()
  const { i18n } = useTranslation()
  const { setTheme } = useTheme()
  const appliedForUserId = useRef<string | null>(null)

  useEffect(() => {
    if (!session?.user || appliedForUserId.current === session.user.id) return
    appliedForUserId.current = session.user.id

    const { localePreference, themePreference } = getPreferenceFields(session.user)

    if (localePreference && localePreference !== i18n.language) {
      localStorage.setItem(LOCALE_STORAGE_KEY, localePreference)
      void i18n.changeLanguage(localePreference)
    }
    if (themePreference) {
      setTheme(themePreference, { sync: false })
    }
  }, [session, i18n, setTheme])

  return null
}
