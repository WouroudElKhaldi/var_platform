import { useTranslation } from 'react-i18next'

export function CorrectionPolicyPage() {
  const { t } = useTranslation('static')
  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-12">
      <div>
        <h1 className="font-heading text-3xl text-foreground">{t('correctionPolicy.title')}</h1>
        <p className="mt-2 text-muted-foreground">{t('correctionPolicy.intro')}</p>
      </div>
      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-primary">{t('correctionPolicy.howTitle')}</h2>
        <p className="leading-relaxed text-muted-foreground">{t('correctionPolicy.howBody')}</p>
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-primary">{t('correctionPolicy.reportTitle')}</h2>
        <p className="leading-relaxed text-muted-foreground">{t('correctionPolicy.reportBody')}</p>
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-primary">{t('correctionPolicy.whyTitle')}</h2>
        <p className="leading-relaxed text-muted-foreground">{t('correctionPolicy.whyBody')}</p>
      </section>
    </div>
  )
}
