import { useTranslation } from 'react-i18next'
import { motion } from 'motion/react'
import { resolveContentIcon } from '@/components/composite/iconMap'
import { useMotionPreset } from '@/lib/motion-utils'
import type { StaticPage, StaticPageSection } from '@/types'

function useLocalized() {
  const { i18n } = useTranslation()
  const isAr = i18n.language === 'ar'
  return {
    isAr,
    title: (s: StaticPageSection) => (isAr ? s.titleAr : s.titleEn),
    body: (s: StaticPageSection) => (isAr ? s.bodyAr : s.bodyEn),
  }
}

/** Stable DOM id for a section, used by the document layout's table of contents. */
function anchorId(section: StaticPageSection) {
  return `section-${section.id}`
}

/* ------------------------------------------------------------------ *
 * Document layout — Privacy, Terms, Funding, Correction Policy
 * ------------------------------------------------------------------ */

export function DocumentLayout({ page }: { page: StaticPage }) {
  const { t } = useTranslation('static')
  const { title, body } = useLocalized()
  const { reveal, stagger, staggerChild } = useMotionPreset()

  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-14">
      {/* Contents rail. A policy page is reference material — people arrive
          looking for one clause, not to read top to bottom, so it gets a
          persistent map rather than making them scroll and scan. */}
      <aside className="lg:sticky lg:top-28 lg:self-start">
        <p className="mb-3 text-xs font-semibold tracking-[0.14em] text-accent-text uppercase">{t('page.contents')}</p>
        <nav aria-label={t('page.contents')}>
          <ol className="space-y-1 border-s border-border ps-4">
            {page.sections.map((section, i) => (
              <li key={section.id}>
                <a
                  href={`#${anchorId(section)}`}
                  className="group flex items-baseline gap-2 py-1 text-sm text-muted-foreground transition-colors hover:text-accent-text"
                >
                  <span className="font-heading text-xs text-accent tabular-nums">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="group-hover:underline">{title(section)}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </aside>

      <motion.div {...stagger(0.08)} className="min-w-0 space-y-8">
        {page.sections.map((section, i) => {
          const Icon = resolveContentIcon(section.icon)
          const isHighlight = section.variant === 'highlight'
          const isQuote = section.variant === 'quote'

          return (
            <motion.section
              key={section.id}
              {...staggerChild}
              id={anchorId(section)}
              // scroll-mt clears the sticky site header when jumping via the TOC.
              className={`scroll-mt-28 rounded-2xl border p-6 transition-colors sm:p-8 ${
                isHighlight
                  ? 'border-accent/35 bg-accent/6'
                  : 'border-border bg-card hover:border-border/80'
              }`}
            >
              <div className="flex items-center gap-3">
                <span
                  className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${
                    isHighlight ? 'bg-accent text-accent-foreground' : 'bg-brand/8 text-accent-text'
                  }`}
                >
                  <Icon aria-hidden className="size-4" />
                </span>
                <span className="font-heading text-xs text-muted-foreground tabular-nums">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h2 className="text-balance font-heading text-lg text-foreground sm:text-xl">{title(section)}</h2>
              </div>

              {isQuote ? (
                <blockquote className="mt-4 border-s-4 border-s-accent ps-5 text-base leading-relaxed text-foreground/90 italic">
                  {body(section)}
                </blockquote>
              ) : (
                <p className="mt-4 leading-relaxed text-muted-foreground">{body(section)}</p>
              )}
            </motion.section>
          )
        })}

        <motion.p {...reveal(0)} className="pt-2 text-sm text-muted-foreground">
          {t('page.questionsPrompt')}
        </motion.p>
      </motion.div>
    </div>
  )
}

/* ------------------------------------------------------------------ *
 * Cards layout — the Guide
 * ------------------------------------------------------------------ */

export function CardsLayout({ page }: { page: StaticPage }) {
  const { title, body } = useLocalized()
  const { stagger, staggerChild, lift } = useMotionPreset()

  return (
    <div className="mx-auto max-w-5xl px-4 py-14">
      <motion.div {...stagger(0.08)} className="grid gap-5 sm:grid-cols-2">
        {page.sections.map((section) => {
          const Icon = resolveContentIcon(section.icon)
          const isHighlight = section.variant === 'highlight'

          return (
            <motion.div key={section.id} {...staggerChild} className={isHighlight ? 'sm:col-span-2' : undefined}>
              <motion.article
                {...lift(5)}
                className={`group relative h-full overflow-hidden rounded-2xl border p-7 transition-colors ${
                  isHighlight
                    ? 'surface-dots surface-dots-sm border-transparent bg-brand text-brand-foreground'
                    : 'border-border bg-card hover:border-accent/40'
                }`}
              >
                {isHighlight && (
                  <div aria-hidden className="bloom -top-16 size-56 -inset-e-10" style={{ opacity: 0.16 }} />
                )}

                <div
                  className={`relative z-10 flex size-12 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110 ${
                    isHighlight
                      ? 'bg-accent/15 text-accent ring-1 ring-accent/25'
                      : 'bg-brand/8 text-accent-text ring-1 ring-accent/15'
                  }`}
                >
                  <Icon aria-hidden className="size-5" />
                </div>

                <h2
                  className={`relative z-10 mt-5 text-balance font-heading text-lg ${
                    isHighlight ? 'text-brand-foreground' : 'text-foreground'
                  }`}
                >
                  {title(section)}
                </h2>
                <p
                  className={`relative z-10 mt-2.5 leading-relaxed ${
                    isHighlight ? 'text-brand-foreground/75' : 'text-muted-foreground'
                  }`}
                >
                  {body(section)}
                </p>

                {/* Gold rule that draws in on hover, matching ContentCard. */}
                <span
                  aria-hidden
                  className="underline-grow relative z-10 mt-5 block h-0.5 w-12 rounded-full bg-accent"
                />
              </motion.article>
            </motion.div>
          )
        })}
      </motion.div>
    </div>
  )
}
