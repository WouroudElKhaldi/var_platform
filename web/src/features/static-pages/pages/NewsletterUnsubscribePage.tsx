import { useTranslation } from 'react-i18next'
import { MailX } from 'lucide-react'

export function NewsletterUnsubscribePage() {
  const { t } = useTranslation('static')
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-4 text-center">
      <MailX className="size-10 text-muted-foreground" />
      <h1 className="text-xl font-semibold text-foreground">{t('newsletter.unsubscribeTitle')}</h1>
      <p className="text-muted-foreground">{t('newsletter.unsubscribeBody')}</p>
    </div>
  )
}
