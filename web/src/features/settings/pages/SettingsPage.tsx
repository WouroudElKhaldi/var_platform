import { useTranslation } from 'react-i18next'
import { Palette, Building2, Plug } from 'lucide-react'
import { PageHeader } from '@/components/composite/PageHeader'
import { FormSection } from '@/components/composite/FormSection'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import logoNavy from '@/assets/brand/logo-en-navy.png'

// UI-only: reflects the real brand values already wired into web/src/index.css
// (Phase 0) so this looks authentic, but nothing here writes to a real
// site_settings table yet — that plumbing is Phase 1 per docs/phases.
export function SettingsPage() {
  const { t } = useTranslation('admin')

  return (
    <div className="max-w-2xl">
      <PageHeader eyebrow={t('settings.eyebrow')} title={t('settings.title')} description={t('settings.description')} />
      <Tabs defaultValue="branding">
        <TabsList>
          <TabsTrigger value="branding">
            <Palette aria-hidden className="me-1.5 size-4" />
            {t('settings.branding')}
          </TabsTrigger>
          <TabsTrigger value="site">
            <Building2 aria-hidden className="me-1.5 size-4" />
            {t('settings.siteDetails')}
          </TabsTrigger>
          <TabsTrigger value="integrations">
            <Plug aria-hidden className="me-1.5 size-4" />
            {t('settings.integrations')}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="branding" className="mt-6">
          <FormSection title={t('settings.branding')} description={t('settings.brandingDescription')} accent>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="primary-color">{t('settings.primaryColor')}</Label>
                <div className="flex items-center gap-2">
                  <input
                    id="primary-color"
                    type="color"
                    defaultValue="#112445"
                    className="size-9 rounded border border-border"
                  />
                  <Input aria-label={t('settings.primaryColor')} defaultValue="#112445" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="secondary-color">{t('settings.secondaryColor')}</Label>
                <div className="flex items-center gap-2">
                  <input
                    id="secondary-color"
                    type="color"
                    defaultValue="#d3b26b"
                    className="size-9 rounded border border-border"
                  />
                  <Input aria-label={t('settings.secondaryColor')} defaultValue="#D3B26B" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="cta-color">{t('settings.ctaColor')}</Label>
                <div className="flex items-center gap-2">
                  <input
                    id="cta-color"
                    type="color"
                    defaultValue="#d3b26b"
                    className="size-9 rounded border border-border"
                  />
                  <Input aria-label={t('settings.ctaColor')} defaultValue="#D3B26B" />
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <Label>{t('settings.logo')}</Label>
              <img src={logoNavy} alt={t('settings.logoAlt')} className="h-10 w-auto rounded border border-border bg-white p-2" />
            </div>
            <Button>{t('settings.save')}</Button>
          </FormSection>
        </TabsContent>

        <TabsContent value="site" className="mt-6">
          <FormSection title={t('settings.siteDetails')} description={t('settings.siteDetailsDescription')} accent>
            <div className="space-y-2">
              <Label htmlFor="site-name">{t('settings.siteName')}</Label>
              <Input id="site-name" defaultValue="VAR — Validated Arab Reports" />
            </div>
            <Button>{t('settings.save')}</Button>
          </FormSection>
        </TabsContent>

        <TabsContent value="integrations" className="mt-6">
          <FormSection title={t('settings.integrations')} description={t('settings.integrationsDescription')} accent>
            <div className="space-y-2">
              <Label htmlFor="smtp-host">{t('settings.smtpHost')}</Label>
              <Input id="smtp-host" placeholder="smtp-relay.brevo.com" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="gemini-api-key">{t('settings.geminiApiKey')}</Label>
              <Input id="gemini-api-key" type="password" placeholder="••••••••" />
            </div>
            <Button>{t('settings.save')}</Button>
          </FormSection>
        </TabsContent>
      </Tabs>
    </div>
  )
}
