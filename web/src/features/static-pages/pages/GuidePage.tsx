import { useTranslation } from 'react-i18next'
import { BookOpen, Flag, ShieldAlert, Tags } from 'lucide-react'

export function GuidePage() {
  const { t } = useTranslation('static')
  const sections = [
    { icon: BookOpen, key: 'section1' },
    { icon: Tags, key: 'section2' },
    { icon: Flag, key: 'section3' },
    { icon: ShieldAlert, key: 'section4' },
  ] as const

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-12">
      <div>
        <h1 className="font-heading text-3xl text-foreground">{t('guide.title')}</h1>
        <p className="mt-2 text-muted-foreground">{t('guide.intro')}</p>
      </div>
      <div className="space-y-6">
        {sections.map(({ icon: Icon, key }) => (
          <div key={key} className="flex gap-4 rounded-lg border border-border p-5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Icon className="size-5" />
            </div>
            <div>
              <h2 className="mb-1 font-semibold text-foreground">{t(`guide.${key}Title`)}</h2>
              <p className="text-sm leading-relaxed text-muted-foreground">{t(`guide.${key}Body`)}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
