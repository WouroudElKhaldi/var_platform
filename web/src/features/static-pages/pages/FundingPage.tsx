import { useTranslation } from 'react-i18next'

export function FundingPage() {
  const { t } = useTranslation('static')
  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-12">
      <div>
        <h1 className="font-heading text-3xl text-foreground">{t('funding.title')}</h1>
        <p className="mt-2 text-muted-foreground">{t('funding.intro')}</p>
      </div>
      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-primary">{t('funding.sourcesTitle')}</h2>
        <p className="leading-relaxed text-muted-foreground">{t('funding.sourcesBody')}</p>
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-primary">{t('funding.exclusionsTitle')}</h2>
        <p className="leading-relaxed text-muted-foreground">{t('funding.exclusionsBody')}</p>
      </section>
      <section className="space-y-2 rounded-lg border border-s-4 border-s-accent bg-muted/30 p-5">
        <h2 className="text-lg font-semibold text-primary">{t('funding.evidenceTitle')}</h2>
        <p className="leading-relaxed text-muted-foreground">{t('funding.evidenceBody')}</p>
      </section>
    </div>
  )
}
