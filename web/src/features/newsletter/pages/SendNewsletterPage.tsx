import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CheckCircle2, Mailbox } from 'lucide-react'
import { mockEmailTemplates, mockNewsletterSubscribers } from '@/mocks'
import { PageHeader } from '@/components/composite/PageHeader'
import { FormSection } from '@/components/composite/FormSection'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

export function SendNewsletterPage() {
  const { t } = useTranslation('admin')
  const [sent, setSent] = useState(false)
  const activeSubscriberCount = mockNewsletterSubscribers.filter((s) => s.status === 'SUBSCRIBED').length

  return (
    <div className="max-w-xl">
      <PageHeader
        eyebrow={t('sendNewsletter.eyebrow')}
        title={t('sendNewsletter.title')}
        description={t('sendNewsletter.description', { count: activeSubscriberCount })}
      />
      {sent ? (
        <div className="flex flex-col items-center gap-2 rounded-lg border border-border bg-card py-12 text-center">
          <div aria-hidden className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <CheckCircle2 className="size-6" />
          </div>
          <p className="font-medium text-foreground">{t('sendNewsletter.success')}</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            {t('sendNewsletter.successDetail', { count: activeSubscriberCount })}
          </p>
          <Button variant="outline" size="sm" className="mt-2" onClick={() => setSent(false)}>
            {t('sendNewsletter.sendAnother')}
          </Button>
        </div>
      ) : (
        <FormSection title={t('sendNewsletter.title')} description={t('sendNewsletter.formDescription')} accent>
          <div className="space-y-2">
            <Label htmlFor="newsletter-template">{t('sendNewsletter.template')}</Label>
            <Select>
              <SelectTrigger id="newsletter-template">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {mockEmailTemplates.map((tpl) => (
                  <SelectItem key={tpl.key} value={tpl.key}>
                    {tpl.key}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="newsletter-subject">{t('sendNewsletter.subject')}</Label>
            <Input id="newsletter-subject" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="newsletter-content">{t('sendNewsletter.content')}</Label>
            <Textarea id="newsletter-content" rows={6} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="newsletter-segment">{t('sendNewsletter.segment')}</Label>
            <Select defaultValue="all">
              <SelectTrigger id="newsletter-segment">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('sendNewsletter.allSubscribers')}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2 rounded-md bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
            <Mailbox aria-hidden className="size-4 shrink-0" />
            {t('sendNewsletter.recipientHint', { count: activeSubscriberCount })}
          </div>
          <Button onClick={() => setSent(true)}>{t('sendNewsletter.send')}</Button>
        </FormSection>
      )}
    </div>
  )
}
