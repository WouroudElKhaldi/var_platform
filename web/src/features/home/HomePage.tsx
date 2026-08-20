import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowLeft, ArrowRight, Bot, ImageOff, Send, ShieldCheck, Video } from 'lucide-react'
import { useFactChecks, useVerdictCounts } from '@/features/fact-checks/hooks/useFactChecks'
import { FactCheckCard } from '@/features/fact-checks/components/FactCheckCard'
import { AnimatedCounter } from '@/features/fact-checks/components/AnimatedCounter'
import { VerdictBadge } from '@/components/composite/VerdictBadge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { mockCategories } from '@/mocks'
import { useMotionPreset } from '@/lib/motion-utils'

// Cap stagger delay so a long "latest" grid never accumulates an absurd
// entrance time — only the first visible batch staggers meaningfully.
const MAX_STAGGER_INDEX = 6

export function HomePage() {
  const { t, i18n } = useTranslation(['factChecks', 'common', 'nav'])
  const isAr = i18n.language === 'ar'
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight
  const { data: factChecks, isPending } = useFactChecks()
  const { data: verdictCounts } = useVerdictCounts()
  const { fade, reveal } = useMotionPreset()

  const [featured, ...rest] = factChecks ?? []

  return (
    <div>
      {/* Masthead / hero — leads with the top story, like a real news homepage.
          Plays once on first paint (initial/animate, not whileInView-gated). */}
      <section className="relative overflow-hidden border-b border-border bg-sidebar text-sidebar-foreground">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '22px 22px' }}
        />
        <div
          className="pointer-events-none absolute -inset-e-24 -top-24 size-96 rounded-full bg-accent/20 blur-3xl"
          aria-hidden
        />

        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:py-20">
          <motion.div {...fade(0)} className="mb-8 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
              <span className="size-1.5 animate-pulse rounded-full bg-accent-foreground" />
              {t('home.liveLabel')}
            </span>
            <p className="text-sm text-sidebar-foreground/70">{t('tagline', { ns: 'common' })}</p>
          </motion.div>

          {isPending ? (
            <Skeleton className="h-72 w-full bg-white/10" />
          ) : featured ? (
            <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
              <motion.div {...fade(0.08)}>
                <Link
                  to={`/fact-checks/${featured.slug}`}
                  viewTransition
                  className="group relative flex min-h-72 flex-col justify-end overflow-hidden rounded-2xl border border-white/10 bg-white/5 p-8 transition-colors hover:bg-white/8"
                >
                  <div className="mb-4 flex items-center gap-2">
                    {featured.verdict && <VerdictBadge verdict={featured.verdict} />}
                    {featured.category && (
                      <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs text-sidebar-foreground/80">
                        {isAr ? featured.category.nameAr : featured.category.nameEn}
                      </span>
                    )}
                  </div>
                  <h1 className="font-heading text-2xl leading-snug text-sidebar-foreground transition-colors group-hover:text-accent sm:text-3xl">
                    {isAr ? featured.titleAr : featured.titleEn}
                  </h1>
                  <p className="mt-3 max-w-xl text-sidebar-foreground/70">{isAr ? featured.summaryAr : featured.summaryEn}</p>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-accent">
                    {t('home.readMore')}
                    <ArrowIcon className="size-4 transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
                  </span>
                </Link>
              </motion.div>

              <div className="flex flex-col gap-3">
                {rest.slice(0, 3).map((fc, i) => (
                  <motion.div key={fc.id} {...fade(0.16 + i * 0.08)}>
                    <Link
                      to={`/fact-checks/${fc.slug}`}
                      viewTransition
                      className="group flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 p-4 hover:bg-white/8"
                    >
                      {fc.verdict && (
                        <span className="mt-1 size-2.5 shrink-0 rounded-full" style={{ backgroundColor: fc.verdict.color }} />
                      )}
                      <span className="line-clamp-2 text-sm font-medium text-sidebar-foreground/90 transition-colors group-hover:text-accent">
                        {isAr ? fc.titleAr : fc.titleEn}
                      </span>
                    </Link>
                  </motion.div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* Verdict stats — count-up fires once the widget scrolls into view */}
      {verdictCounts && verdictCounts.length > 0 && (
        <section className="border-b border-border bg-muted/30 py-8">
          <div className="mx-auto max-w-7xl px-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm font-semibold text-muted-foreground">{t('home.verdictWidgetTitle')}</span>
              <div className="flex flex-wrap gap-2">
                {verdictCounts.map(({ verdict, count }, i) => (
                  <motion.div key={verdict!.id} {...reveal(Math.min(i, MAX_STAGGER_INDEX) * 0.05)}>
                    <Link
                      to={`/fact-checks?verdict=${verdict!.id}`}
                      className="flex items-center gap-2 rounded-full border border-border bg-card px-4 py-1.5 transition-all hover:-translate-y-0.5 hover:shadow-md"
                    >
                      <span className="size-2.5 rounded-full" style={{ backgroundColor: verdict!.color }} />
                      <span className="font-semibold text-foreground">
                        <AnimatedCounter value={count} />
                      </span>
                      <span className="text-sm text-muted-foreground">{isAr ? verdict!.labelAr : verdict!.labelEn}</span>
                    </Link>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* About VAR — credibility/mission section, ahead of the content browsing
          below (Hero > Proof > Credibility > Solution overview, per the
          trust-and-conversion landing pattern). No new entrance motion beyond
          the shared whileInView reveal already used across the public site. */}
      <section className="border-b border-border py-14">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 lg:grid-cols-[1.2fr_1fr] lg:items-center">
          <motion.div {...reveal(0)}>
            <p className="text-xs font-semibold tracking-wide text-accent uppercase">{t('home.aboutEyebrow')}</p>
            <h2 className="mt-2 font-heading text-2xl text-foreground sm:text-3xl">{t('home.aboutTitle')}</h2>
            <p className="mt-4 max-w-xl leading-relaxed text-muted-foreground">{t('home.aboutBody')}</p>
            <Link to="/about" className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline">
              {t('home.aboutLink')}
              <ArrowIcon className="size-4" />
            </Link>
          </motion.div>
          {/* bg-sidebar, not bg-primary — --primary flips to gold in dark
              mode, which made this panel's gold icon (text-accent, gold in
              both themes) disappear against a gold background. --sidebar
              stays navy in both themes (same reason Hero/Footer use it). */}
          <motion.div {...reveal(0.08)} className="relative overflow-hidden rounded-2xl bg-sidebar p-10 text-sidebar-foreground">
            <div
              className="pointer-events-none absolute inset-0 opacity-10"
              style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '18px 18px' }}
              aria-hidden
            />
            <ShieldCheck className="relative size-16 text-accent" strokeWidth={1.5} />
          </motion.div>
        </div>
      </section>

      {/* AI & deepfakes — the "solution overview" the credibility section sets
          up: names the modern threat, then shows the three concrete ways VAR
          checks it. */}
      <section className="border-b border-border bg-muted/30 py-14">
        <div className="mx-auto max-w-7xl px-4">
          <motion.div {...reveal(0)} className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-accent uppercase">{t('home.aiEyebrow')}</p>
            <h2 className="mt-2 font-heading text-2xl text-foreground sm:text-3xl">{t('home.aiTitle')}</h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">{t('home.aiIntro')}</p>
          </motion.div>
          <div className="mt-10 grid gap-5 sm:grid-cols-3">
            {[
              { icon: Bot, titleKey: 'home.aiPoint1Title', bodyKey: 'home.aiPoint1Body' },
              { icon: Video, titleKey: 'home.aiPoint2Title', bodyKey: 'home.aiPoint2Body' },
              { icon: ImageOff, titleKey: 'home.aiPoint3Title', bodyKey: 'home.aiPoint3Body' },
            ].map(({ icon: Icon, titleKey, bodyKey }, i) => (
              <motion.div
                key={titleKey}
                {...reveal(Math.min(i, MAX_STAGGER_INDEX) * 0.06)}
                className="rounded-xl border border-border bg-card p-6"
              >
                <div className="flex size-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="size-5" />
                </div>
                <h3 className="mt-4 font-semibold text-foreground">{t(titleKey)}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{t(bodyKey)}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Category quick links */}
      <section className="mx-auto max-w-7xl px-4 pt-8">
        <div className="flex flex-wrap gap-2">
          {mockCategories.map((c) => (
            <Link
              key={c.id}
              to={`/fact-checks?category=${c.slug}`}
              className="rounded-full bg-secondary/60 px-3.5 py-1.5 text-sm text-secondary-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              {isAr ? c.nameAr : c.nameEn}
            </Link>
          ))}
        </div>
      </section>

      {/* Latest grid — staggered reveal on scroll-into-view; each card's
          verdict badge fires its own signature stamp as it appears. */}
      <section className="mx-auto max-w-7xl px-4 py-10">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="font-heading text-xl text-foreground">{t('home.featuredTitle')}</h2>
          <Button variant="ghost" asChild>
            <Link to="/fact-checks">{t('home.viewAll')}</Link>
          </Button>
        </div>

        {isPending ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-64 w-full" />
            ))}
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {rest.slice(0, 6).map((fc, i) => (
              <motion.div key={fc.id} {...reveal(Math.min(i, MAX_STAGGER_INDEX) * 0.06)}>
                <FactCheckCard factCheck={fc} />
              </motion.div>
            ))}
          </div>
        )}
      </section>

      {/* Closing CTA — clear conversion path per the landing pattern.
          /submit-claim is already wrapped in ProtectedRoute (see App.tsx), so
          a signed-out click bounces to /login with `state.from` set and
          returns here automatically after login — no auth check needed here. */}
      {/* bg-accent (gold), deliberately not bg-primary — --primary and
          --sidebar (the footer's background) are the exact same navy, so a
          navy CTA band sitting directly above the navy footer had no visible
          seam between them. Gold reads as a clear third band, and doubles
          as "this is the one action on the page that matters." */}
      <section className="relative overflow-hidden bg-accent py-16 text-accent-foreground">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, black 1px, transparent 0)', backgroundSize: '22px 22px' }}
          aria-hidden
        />
        <motion.div {...reveal(0)} className="relative mx-auto max-w-2xl px-4 text-center">
          <h2 className="font-heading text-2xl text-accent-foreground sm:text-3xl">{t('home.ctaTitle')}</h2>
          <p className="mt-3 text-accent-foreground/80">{t('home.ctaBody')}</p>
          <Button asChild size="lg" className="mt-6 bg-primary text-primary-foreground hover:bg-primary/90">
            <Link to="/submit-claim" className="gap-2">
              {t('home.ctaButton')}
              <Send className="size-4 rtl:-scale-x-100" />
            </Link>
          </Button>
        </motion.div>
      </section>
    </div>
  )
}
