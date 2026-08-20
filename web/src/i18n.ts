import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

// RTL (Arabic) is the primary layout direction for this project — see CLAUDE.md.
export const RTL_LANGUAGES = new Set(['ar'])
export const LOCALE_STORAGE_KEY = 'var-locale'

export function applyDocumentDirection(language: string) {
  document.documentElement.lang = language
  document.documentElement.dir = RTL_LANGUAGES.has(language) ? 'rtl' : 'ltr'
}

// Auto-load every locales/<lang>/<namespace>.json file — one namespace per
// feature (tech-stack.md's i18n convention), no manual wiring needed as new
// feature namespaces get added.
const arModules = import.meta.glob('./locales/ar/*.json', { eager: true }) as Record<string, { default: Record<string, unknown> }>
const enModules = import.meta.glob('./locales/en/*.json', { eager: true }) as Record<string, { default: Record<string, unknown> }>

function toNamespaceResources(modules: Record<string, { default: Record<string, unknown> }>) {
  const resources: Record<string, Record<string, unknown>> = {}
  for (const path in modules) {
    const namespace = path.split('/').pop()!.replace('.json', '')
    resources[namespace] = modules[path].default
  }
  return resources
}

i18n.use(initReactI18next).init({
  resources: {
    ar: toNamespaceResources(arModules),
    en: toNamespaceResources(enModules),
  },
  // Logged-out preference lives in localStorage; a logged-in user's saved
  // localePreference (from their account) overrides this once the session
  // resolves — see PreferenceHydrator.
  lng: localStorage.getItem(LOCALE_STORAGE_KEY) || 'ar',
  fallbackLng: 'ar',
  defaultNS: 'common',
  interpolation: { escapeValue: false },
})

i18n.on('languageChanged', applyDocumentDirection)
applyDocumentDirection(i18n.language)

export default i18n
