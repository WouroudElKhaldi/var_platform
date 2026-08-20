import { useTranslation } from 'react-i18next'

export function TermsPage() {
  const { t } = useTranslation('static')
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="font-heading text-3xl text-foreground">{t('terms.title')}</h1>
      <p className="mt-4 leading-relaxed text-muted-foreground">{t('terms.body')}</p>
    </div>
  )
}
