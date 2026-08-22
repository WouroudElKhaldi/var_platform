import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowLeft, ArrowRight, FileCheck2, Layers, Users } from 'lucide-react'
import { useCategories } from '@/features/taxonomy/hooks/useTaxonomy'
import { useFactChecksPaginated } from '@/features/fact-checks/hooks/useFactChecks'
import { usePublicTeam } from '@/features/team/hooks/useTeam'
import { StaticPageView } from '../components/StaticPageView'
import { AnimatedCounter } from '@/features/fact-checks/components/AnimatedCounter'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { getInitials } from '@/lib/utils'
import { useMotionPreset } from '@/lib/motion-utils'

// Mission/vision/team copy comes from the editable page content; the stats and
// the team grid are derived from live data, so they stay correct on their own
// and aren't things staff should have to retype in a content editor.
export function AboutPage() {
  const { t, i18n } = useTranslation('static')
  const isAr = i18n.language === 'ar'
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight
  const { reveal, stagger, staggerChild, lift } = useMotionPreset()

  const { data: categories = [] } = useCategories()
  const { data: team = [] } = usePublicTeam()
  // Only the total is needed, so ask for a single row and read the count.
  const { data: publishedPage } = useFactChecksPaginated({ pageSize: 1 })

  // Real counts derived from the app's own data — not invented figures. There's
  // no "founded year" anywhere in the data, so that stat is intentionally
  // omitted rather than fabricated.
  const stats = [
    { icon: FileCheck2, value: publishedPage?.total ?? 0, label: t('about.statFactChecks') },
    { icon: Layers, value: categories.length, label: t('about.statCategories') },
    { icon: Users, value: team.length, label: t('about.statTeam') },
  ]

  return (
    <StaticPageView slug="about">
      {/* Stat band — sits between the mission copy and the team, the same
          "hero > proof > people" order the homepage uses. */}
      <section className="border-y border-border bg-muted/40 py-12">
        <motion.div {...stagger(0.07)} className="mx-auto grid max-w-5xl gap-4 px-4 sm:grid-cols-3">
          {stats.map((s) => (
            <motion.div
              key={s.label}
              {...staggerChild}
              className="flex items-center gap-4 rounded-2xl border border-border bg-card p-5"
            >
              <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-brand/8 text-accent-text ring-1 ring-accent/15">
                <s.icon aria-hidden className="size-5" />
              </div>
              <div className="min-w-0">
                <p className="font-heading text-3xl text-foreground tabular-nums">
                  <AnimatedCounter value={s.value} />
                </p>
                <p className="truncate text-sm text-muted-foreground">{s.label}</p>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* Team */}
      <section className="mx-auto max-w-5xl px-4 py-16">
        <motion.div {...reveal(0)} className="mb-8">
          <p className="text-xs font-semibold tracking-[0.14em] text-accent-text uppercase">{t('about.teamEyebrow')}</p>
          <h2 className="mt-2.5 text-balance font-heading text-2xl text-foreground sm:text-3xl">{t('about.team')}</h2>
          <div aria-hidden className="mt-3 h-0.5 w-16 rounded-full bg-linear-to-r from-accent to-accent/0 rtl:bg-linear-to-l" />
        </motion.div>

        <motion.div {...stagger(0.06)} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {team.map((m) => (
            <motion.div key={m.id} {...staggerChild}>
              <motion.div
                {...lift(4)}
                className="group flex items-center gap-4 rounded-2xl border border-border bg-card p-5 transition-colors hover:border-accent/40"
              >
                <Avatar size="lg" className="ring-2 ring-accent/15 transition-all group-hover:ring-accent/40">
                  {m.image && <AvatarImage src={m.image} alt="" />}
                  <AvatarFallback className="bg-brand/8 font-heading text-accent-text">
                    {getInitials(m.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">{m.name}</p>
                  {/* A user can hold more than one role, so this joins them
                      rather than assuming a single primary one. */}
                  <p className="truncate text-sm text-muted-foreground">
                    {m.roles.map((role) => t(`about.roles.${role.toLowerCase()}`, role)).join(' · ')}
                  </p>
                </div>
              </motion.div>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* Closing CTA — the About page is where a reader decides whether to
          trust the methodology, so it hands them straight to it. */}
      <section className="surface-dots-ink relative overflow-hidden bg-accent py-14 text-accent-foreground">
        <motion.div {...reveal(0)} className="relative z-10 mx-auto max-w-2xl px-4 text-center">
          <h2 className="text-balance font-heading text-2xl text-accent-foreground sm:text-3xl">
            {t('about.ctaTitle')}
          </h2>
          <p className="mt-3 text-accent-foreground/80">{t('about.ctaBody')}</p>
          <Button asChild size="lg" className="mt-6 bg-brand text-brand-foreground hover:bg-brand/92">
            <Link to="/methodology" className="gap-2">
              {t('about.ctaButton')}
              <ArrowIcon className="size-4" />
            </Link>
          </Button>
        </motion.div>
      </section>
    </StaticPageView>
  )
}
