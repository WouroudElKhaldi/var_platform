import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'

export function ContactPage() {
  const { t } = useTranslation('static')
  const [sent, setSent] = useState(false)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSent(true)
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <h1 className="font-heading text-3xl text-foreground">{t('contact.title')}</h1>
      <p className="mt-2 text-muted-foreground">{t('contact.description')}</p>

      {sent ? (
        <p className="mt-8 rounded-md bg-muted p-4 text-sm text-muted-foreground">{t('contact.success')}</p>
      ) : (
        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">{t('contact.name')}</Label>
            <Input id="name" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">{t('contact.email')}</Label>
            <Input id="email" type="email" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="subject">{t('contact.subject')}</Label>
            <Input id="subject" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="message">{t('contact.message')}</Label>
            <Textarea id="message" rows={5} required />
          </div>
          <div className="flex items-center gap-2">
            <Checkbox id="joinTeam" />
            <Label htmlFor="joinTeam" className="font-normal">
              {t('contact.joinTeam')}
            </Label>
          </div>
          <Button type="submit">{t('contact.submit')}</Button>
        </form>
      )}
    </div>
  )
}
