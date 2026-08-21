import { useTranslation } from 'react-i18next'
import { CheckCircle2 } from 'lucide-react'

export function NewsletterConfirmPage() {
  const { t } = useTranslation('static')
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-4 text-center">
      <CheckCircle2 className="size-10 text-accent-text" />
      <h1 className="text-xl font-semibold text-foreground">{t('newsletter.confirmTitle')}</h1>
      <p className="text-muted-foreground">{t('newsletter.confirmBody')}</p>
    </div>
  )
}
