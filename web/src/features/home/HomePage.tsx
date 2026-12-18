import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { motion, useScroll, useTransform } from 'motion/react'
import { useRef } from 'react'
import { ArrowLeft, ArrowRight, Bot, ImageOff, Send, ShieldCheck, Sparkles, Video } from 'lucide-react'
import { useFactChecks, useVerdictCounts } from '@/features/fact-checks/hooks/useFactChecks'
import { FactCheckCard } from '@/features/fact-checks/components/FactCheckCard'
import { AnimatedCounter } from '@/features/fact-checks/components/AnimatedCounter'
import { VerdictBadge } from '@/components/composite/VerdictBadge'
import { CoverArt } from '@/components/composite/CoverArt'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useCategories } from '@/features/taxonomy/hooks/useTaxonomy'
import { useMotionPreset } from '@/lib/motion-utils'

export function HomePage() {
  const { t, i18n } = useTranslation(['factChecks', 'common', 'nav'])
  const isAr = i18n.language === 'ar'
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight
  const { data: factChecks, isPending } = useFactChecks()
  const { data: verdictCounts } = useVerdictCounts()
  const { fade, riseIn, stagger, staggerChild, reduced } = useMotionPreset()
  const { data: categories = [] } = useCategories()

  const [featured, ...rest] = factChecks ?? []

  // Hero parallax — the artwork drifts slower than the page, so the masthead
  // gains depth on scroll. Disabled wholesale under reduced motion (the
  // transform is simply never applied).
  const heroRef = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] })
  const artY = useTransform(scrollYProgress, [0, 1], ['0%', '18%'])
  const copyY = useTransform(scrollYProgress, [0, 1], ['0%', '-8%'])
  const heroFade = useTransform(scrollYProgress, [0, 0.85], [1, 0.25])

  return (
    <div>
      {/* ------------------------------------------------------------------
          Masthead — leads with the top story, like a real news homepage.
          Plays once on first paint (initial/animate, not whileInView-gated).
          ------------------------------------------------------------------ */}
      <section
        ref={heroRef}
        className="surface-dots surface-dots-lg relative overflow-hidden border-b border-border bg-brand text-brand-foreground"
      >
        <motion.div
          aria-hidden
          className="bloom bloom-drift -top-40 size-136 -inset-e-40"
          style={{ opacity: 0.22 }}
        />
        <div
          aria-hidden
          className="bloom -bottom-56 size-96 -inset-s-24"
          style={{ opacity: 0.12 }}
        />

        <motion.div
          style={reduced ? undefined : { y: copyY, opacity: heroFade }}
          className="relative z-10 mx-auto max-w-7xl px-4 py-16 sm:py-24"
        >
          <motion.div {...fade(0)} className="mb-9 flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
              <span className="size-1.5 animate-pulse rounded-full bg-accent-foreground" />
              {t('home.liveLabel')}
            </span>
            <p className="text-sm text-brand-foreground/70">{t('tagline', { ns: 'common' })}</p>
          </motion.div>

          {isPending ? (
            <Skeleton className="h-80 w-full bg-white/10" />
          ) : featured ? (
            <div className="grid gap-8 lg:grid-cols-[1.45fr_1fr]">
              <motion.div {...fade(0.08)}>
                <Link
                  to={`/fact-checks/${featured.slug}`}
                  viewTransition
                  className="group relative flex min-h-88 flex-col justify-end overflow-hidden rounded-3xl border border-white/12 outline-none focus-visible:ring-3 focus-visible:ring-accent/60"
                >
                  {/* The lead story now carries real artwork rather than a flat
                      tinted panel — same generated art the cards use, at hero scale. */}
                  <motion.div style={reduced ? undefined : { y: artY }} className="absolute inset-0 -z-10 scale-110">
                    <CoverArt seed={featured.slug} className="size-full" />
                  </motion.div>
                  <div className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-t from-brand via-brand/70 to-brand/15" />

                  <div className="p-8 sm:p-10">
                    <div className="mb-5 flex flex-wrap items-center gap-2">
                      {featured.verdict && <VerdictBadge verdict={featured.verdict} size="lg" />}
                      {featured.category && (
                        <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs text-brand-foreground/80 backdrop-blur-sm">
                          {isAr ? featured.category.nameAr : featured.category.nameEn}
                        </span>
                      )}
                    </div>
                    <h1 className="text-balance font-heading text-3xl leading-[1.15] text-brand-foreground transition-colors duration-300 group-hover:text-accent sm:text-4xl lg:text-5xl">
                      {isAr ? featured.titleAr : featured.titleEn}
                    </h1>
                    <p className="mt-4 max-w-xl leading-relaxed text-brand-foreground/72">
                      {isAr ? featured.summaryAr : featured.summaryEn}
                    </p>
                    <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-accent">
                      {t('home.readMore')}
                      <ArrowIcon className="size-4 transition-transform duration-300 group-hover:translate-x-1.5 rtl:group-hover:-translate-x-1.5" />
                    </span>
                  </div>
                </Link>
              </motion.div>

              <motion.div {...stagger(0.09, 0.2)} className="flex flex-col gap-3">
                <p className="text-xs font-semibold tracking-[0.14em] text-accent uppercase">
                  {t('home.verdictWidgetTitle')}
                </p>
                {rest.slice(0, 4).map((fc) => (
                  <motion.div key={fc.id} {...staggerChild}>
                    <Link
                      to={`/fact-checks/${fc.slug}`}
                      viewTransition
                      className="group flex items-start gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 transition-all duration-300 hover:border-accent/40 hover:bg-white/10"
                    >
                      {fc.verdict && (
                        <span
                          className="mt-1.5 size-2.5 shrink-0 rounded-full ring-4 transition-all duration-300 group-hover:ring-6"
                          style={{
                            backgroundColor: fc.verdict.color,
                            // Halo in the verdict's own color, so the ring reads
                            // as belonging to the dot rather than a grey outline.
                            ['--tw-ring-color' as string]: `color-mix(in srgb, ${fc.verdict.color} 28%, transparent)`,
                          }}
                        />
                      )}
                      <span className="line-clamp-2 text-sm font-medium text-brand-foreground/90 transition-colors group-hover:text-accent">
                        {isAr ? fc.titleAr : fc.titleEn}
                      </span>
                    </Link>
                  </motion.div>
                ))}
              </motion.div>
            </div>
          ) : null}
        </motion.div>
      </section>

      {/* ------------------------------------------------------------------
          Verdict stats — count-up fires once the widget scrolls into view.
          ------------------------------------------------------------------ */}
      {verdictCounts && verdictCounts.length > 0 && (
        <section className="border-b border-border bg-muted/40 py-10">
          <div className="mx-auto max-w-7xl px-4">
            <motion.div {...stagger(0.045)} className="flex flex-wrap items-center gap-3">
              <span className="text-sm font-semibold text-muted-foreground">{t('home.verdictWidgetTitle')}</span>
              <div className="flex flex-wrap gap-2">
                {verdictCounts.map(({ verdict, count }) => (
                  <motion.div key={verdict!.id} {...staggerChild}>
                    <Link
                      to={`/fact-checks?verdict=${verdict!.id}`}
                      className="group flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 transition-all duration-300 hover:-translate-y-0.5 hover:border-accent/50 hover:elevate-2"
                    >
                      <span
                        className="size-2.5 rounded-full transition-transform duration-300 group-hover:scale-125"
                        style={{ backgroundColor: verdict!.color }}
                      />
                      <span className="font-semibold text-foreground tabular-nums">
                        <AnimatedCounter value={count} />
                      </span>
                      <span className="text-sm text-muted-foreground">{isAr ? verdict!.labelAr : verdict!.labelEn}</span>
                    </Link>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </div>
        </section>
      )}

      {/* ------------------------------------------------------------------
          About VAR — credibility/mission section (Hero > Proof > Credibility >
          Solution overview, per the trust-and-conversion landing pattern).
          ------------------------------------------------------------------ */}
      <section className="border-b border-border py-20">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 lg:grid-cols-[1.2fr_1fr] lg:items-center">
          <motion.div {...riseIn(0)}>
            <p className="text-xs font-semibold tracking-[0.14em] text-accent-text uppercase">{t('home.aboutEyebrow')}</p>
            <h2 className="mt-3 text-balance font-heading text-3xl leading-tight text-foreground sm:text-4xl">
              {t('home.aboutTitle')}
            </h2>
            <div aria-hidden className="mt-4 h-0.5 w-16 rounded-full bg-accent" />
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground">{t('home.aboutBody')}</p>
            <Link
              to="/about"
              className="group mt-6 inline-flex items-center gap-2 text-sm font-semibold text-accent-text hover:text-accent"
            >
              {t('home.aboutLink')}
              <ArrowIcon className="size-4 transition-transform duration-300 group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
            </Link>
          </motion.div>

          {/* bg-brand, not bg-primary — --primary flips to gold in dark mode,
              which made this panel's gold icon disappear against a gold
              background. --brand is the stable navy in both themes. */}
          <motion.div
            {...riseIn(0.12)}
            className="surface-dots surface-dots-sm relative overflow-hidden rounded-3xl bg-brand p-12 text-brand-foreground"
          >
            <div aria-hidden className="bloom bloom-drift -top-20 size-64 -inset-e-16" />
            <ShieldCheck className="float-y relative z-10 size-20 text-accent" strokeWidth={1.25} />
            <p className="relative z-10 mt-5 max-w-xs text-sm leading-relaxed text-brand-foreground/70">
              {t('tagline', { ns: 'common' })}
            </p>
          </motion.div>
        </div>
      </section>

      {/* ------------------------------------------------------------------
          AI & deepfakes — the "solution overview" the credibility section
          sets up.
          ------------------------------------------------------------------ */}
      <section className="border-b border-border bg-muted/40 py-20">
        <div className="mx-auto max-w-7xl px-4">
          <motion.div {...riseIn(0)} className="max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.14em] text-accent-text uppercase">
              <Sparkles aria-hidden className="size-3.5" />
              {t('home.aiEyebrow')}
            </p>
            <h2 className="mt-3 text-balance font-heading text-3xl leading-tight text-foreground sm:text-4xl">
              {t('home.aiTitle')}
            </h2>
            <p className="mt-5 leading-relaxed text-muted-foreground">{t('home.aiIntro')}</p>
          </motion.div>

          <motion.div {...stagger(0.1, 0.1)} className="mt-12 grid gap-5 sm:grid-cols-3">
            {[
              { icon: Bot, titleKey: 'home.aiPoint1Title', bodyKey: 'home.aiPoint1Body' },
              { icon: Video, titleKey: 'home.aiPoint2Title', bodyKey: 'home.aiPoint2Body' },
              { icon: ImageOff, titleKey: 'home.aiPoint3Title', bodyKey: 'home.aiPoint3Body' },
            ].map(({ icon: Icon, titleKey, bodyKey }) => (
              <motion.div
                key={titleKey}
                {...staggerChild}
                className="group relative overflow-hidden rounded-2xl border border-border bg-card p-7 transition-all duration-300 hover:-translate-y-1 hover:border-accent/40 hover:elevate-2"
              >
                {/* Gold wash rises from the bottom edge on hover. */}
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-0 bg-linear-to-t from-accent/10 to-transparent transition-[height] duration-500 group-hover:h-full"
                />
                <div className="relative flex size-12 items-center justify-center rounded-xl bg-brand text-accent ring-1 ring-accent/20 transition-transform duration-300 group-hover:scale-110">
                  <Icon className="size-5" />
                </div>
                <h3 className="relative mt-5 font-heading text-lg text-foreground">{t(titleKey)}</h3>
                <p className="relative mt-2 text-sm leading-relaxed text-muted-foreground">{t(bodyKey)}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ------------------------------------------------------------------
          Category quick links
          ------------------------------------------------------------------ */}
      <section className="mx-auto max-w-7xl px-4 pt-12">
        {isPending ? (
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-8 w-24 rounded-full" />
            ))}
          </div>
        ) : (
          <motion.div {...stagger(0.03)} className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <motion.div key={c.id} {...staggerChild}>
                <Link
                  to={`/fact-checks?category=${c.slug}`}
                  className="inline-block rounded-full border border-border bg-card px-4 py-1.5 text-sm text-foreground transition-all duration-300 hover:-translate-y-0.5 hover:border-accent hover:bg-accent hover:text-accent-foreground"
                >
                  {isAr ? c.nameAr : c.nameEn}
                </Link>
              </motion.div>
            ))}
          </motion.div>
        )}
      </section>

      {/* ------------------------------------------------------------------
          Latest — editorial rhythm: one lead item at double width, then the
          standard grid. Every story the same size read as "nothing is the
          lead"; this restores the hierarchy a newsroom front page needs.
          ------------------------------------------------------------------ */}
      <section className="mx-auto max-w-7xl px-4 py-14">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h2 className="font-heading text-2xl text-foreground sm:text-3xl">{t('home.featuredTitle')}</h2>
            <div aria-hidden className="mt-2.5 h-0.5 w-12 rounded-full bg-accent" />
          </div>
          <Button variant="ghost" asChild className="group shrink-0">
            <Link to="/fact-checks" className="gap-1.5">
              {t('home.viewAll')}
              <ArrowIcon className="size-4 transition-transform duration-300 group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
            </Link>
          </Button>
        </div>

        {isPending ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-64 w-full" />
            ))}
          </div>
        ) : (
          <motion.div {...stagger(0.08)} className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {rest.slice(0, 7).map((fc, i) => (
              <motion.div
                key={fc.id}
                {...staggerChild}
                className={i === 0 ? 'sm:col-span-2 lg:row-span-2' : undefined}
              >
                <FactCheckCard factCheck={fc} variant={i === 0 ? 'lead' : 'default'} />
              </motion.div>
            ))}
          </motion.div>
        )}
      </section>

      {/* ------------------------------------------------------------------
          Closing CTA. bg-accent (gold), deliberately not bg-brand — the footer
          below is navy, so a navy CTA band had no visible seam against it.
          Gold reads as a clear third band and doubles as "this is the one
          action on the page that matters."
          ------------------------------------------------------------------ */}
      <section className="surface-dots-ink relative overflow-hidden bg-accent py-20 text-accent-foreground">
        <motion.div {...riseIn(0)} className="relative z-10 mx-auto max-w-2xl px-4 text-center">
          <h2 className="text-balance font-heading text-3xl text-accent-foreground sm:text-4xl">{t('home.ctaTitle')}</h2>
          <p className="mt-4 text-accent-foreground/80">{t('home.ctaBody')}</p>
          <Button
            asChild
            size="lg"
            className="sweep-on-hover mt-8 bg-brand text-brand-foreground transition-transform duration-300 hover:scale-105 hover:bg-brand/92"
          >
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
