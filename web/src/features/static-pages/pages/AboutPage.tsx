import { useTranslation } from 'react-i18next'
import { FileCheck2, Layers, Users } from 'lucide-react'
import { mockCategories, mockFactChecks, mockTeamMembers } from '@/mocks'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Card, CardContent } from '@/components/ui/card'
import { getInitials } from '@/lib/utils'

export function AboutPage() {
  const { t } = useTranslation('static')

  // Real counts derived from the app's own mock data — not invented figures.
  // There's no "founded year" anywhere in mocks/config, so that stat is
  // intentionally omitted rather than fabricated.
  const stats = [
    { icon: FileCheck2, value: mockFactChecks.filter((fc) => fc.publishedAt).length, label: t('about.statFactChecks') },
    { icon: Layers, value: mockCategories.length, label: t('about.statCategories') },
    { icon: Users, value: mockTeamMembers.length, label: t('about.statTeam') },
  ]

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-linear-to-br from-primary to-primary/80 text-primary-foreground">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '22px 22px' }}
          aria-hidden
        />
        <div className="relative mx-auto max-w-3xl px-4 py-16 sm:py-20">
          <h1 className="font-heading text-3xl text-primary-foreground sm:text-4xl">{t('about.title')}</h1>
          <p className="mt-6 text-xs font-semibold tracking-wide text-secondary uppercase">{t('about.mission')}</p>
          <blockquote className="mt-2 border-s-4 border-s-accent ps-6 text-lg leading-relaxed text-primary-foreground/90 sm:text-xl">
            {t('about.missionBody')}
          </blockquote>
        </div>
      </section>

      <div className="mx-auto max-w-3xl space-y-12 px-4 py-12">
        {/* Stat highlights */}
        <section className="grid gap-4 sm:grid-cols-3">
          {stats.map((s) => (
            <Card key={s.label}>
              <CardContent className="flex items-center gap-3 p-4">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <s.icon className="size-5" />
                </div>
                <div>
                  <p className="text-2xl font-semibold text-foreground">{s.value}</p>
                  <p className="text-sm text-muted-foreground">{s.label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-primary">{t('about.vision')}</h2>
          <p className="leading-relaxed text-muted-foreground">{t('about.visionBody')}</p>
        </section>

        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-primary">{t('about.team')}</h2>
          <p className="leading-relaxed text-muted-foreground">{t('about.teamBody')}</p>
          <div className="grid gap-4 sm:grid-cols-2">
            {mockTeamMembers.map((m) => (
              <Card key={m.user.id}>
                <CardContent className="flex items-center gap-3 p-4">
                  <Avatar size="lg">
                    {m.user.image && <AvatarImage src={m.user.image} alt="" />}
                    <AvatarFallback className="bg-primary/10 font-heading text-primary">{getInitials(m.user.name)}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium text-foreground">{m.user.name}</p>
                    <p className="text-sm text-muted-foreground">{t(`about.roles.${m.roleName.toLowerCase()}`, m.roleName)}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
