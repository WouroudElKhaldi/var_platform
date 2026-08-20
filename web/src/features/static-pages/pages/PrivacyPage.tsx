import { useTranslation } from 'react-i18next'

export function PrivacyPage() {
  const { t } = useTranslation('static')
  const sections = ['data', 'use', 'cookies', 'rights', 'contact'] as const

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-12">
      <div>
        <h1 className="font-heading text-3xl text-foreground">{t('privacy.title')}</h1>
        <p className="mt-2 text-muted-foreground">{t('privacy.intro')}</p>
      </div>
      {sections.map((key) => (
        <section key={key} className="space-y-2">
          <h2 className="text-lg font-semibold text-primary">{t(`privacy.${key}Title`)}</h2>
          <p className="leading-relaxed text-muted-foreground">{t(`privacy.${key}Body`)}</p>
        </section>
      ))}
    </div>
  )
}
