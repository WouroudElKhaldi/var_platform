import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { useSession, authClient } from './auth-client'

type Theme = 'light' | 'dark' | 'system'

interface ThemeContextValue {
  theme: Theme
  resolvedTheme: 'light' | 'dark'
  setTheme: (theme: Theme, options?: { sync?: boolean }) => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)
const STORAGE_KEY = 'var-theme'

function getSystemTheme(): 'light' | 'dark' {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function applyTheme(resolved: 'light' | 'dark') {
  document.documentElement.classList.toggle('dark', resolved === 'dark')
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { data: session } = useSession()
  const [theme, setThemeState] = useState<Theme>(() => (localStorage.getItem(STORAGE_KEY) as Theme) || 'system')
  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>(() =>
    theme === 'system' ? getSystemTheme() : theme,
  )

  useEffect(() => {
    const resolved = theme === 'system' ? getSystemTheme() : theme
    setResolvedTheme(resolved)
    applyTheme(resolved)

    if (theme === 'system') {
      const mql = window.matchMedia('(prefers-color-scheme: dark)')
      const listener = () => {
        const next = getSystemTheme()
        setResolvedTheme(next)
        applyTheme(next)
      }
      mql.addEventListener('change', listener)
      return () => mql.removeEventListener('change', listener)
    }
  }, [theme])

  // Logged-in: the preference follows the account (Better Auth's
  // additionalFields), not just this browser. Logged-out: localStorage only.
  // `sync: false` is used by PreferenceHydrator when applying a value that
  // just came *from* the account, so it doesn't immediately write it back.
  function setTheme(next: Theme, options?: { sync?: boolean }) {
    localStorage.setItem(STORAGE_KEY, next)
    setThemeState(next)
    if (options?.sync !== false && session?.user) {
      // See LanguageToggle.tsx for why this needs a manual Record type.
      const payload: Record<string, unknown> = { themePreference: next }
      void authClient.updateUser(payload)
    }
  }

  return <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme }}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider')
  return ctx
}
