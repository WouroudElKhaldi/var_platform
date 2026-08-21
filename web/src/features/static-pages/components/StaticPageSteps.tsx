import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useReducedMotion } from 'motion/react'
import { resolveContentIcon } from '@/components/composite/iconMap'
import type { StaticPage } from '@/types'

gsap.registerPlugin(ScrollTrigger)

/**
 * Steps layout — the one named GSAP use case in the motion spec: a
 * scroll-scrubbed, step-by-step explainer. A connecting line fills as the
 * reader scrolls through the list and each step brightens into focus as it's
 * reached, so the page performs the sequence it's describing.
 *
 * Fully skipped (static list, no JS, no line) under prefers-reduced-motion.
 */
export function StepsLayout({ page }: { page: StaticPage }) {
  const { t, i18n } = useTranslation('static')
  const isAr = i18n.language === 'ar'
  const reduced = useReducedMotion()
  const listRef = useRef<HTMLOListElement>(null)
  const lineRef = useRef<HTMLDivElement>(null)

  // Re-running on section count keeps the scrub accurate after the dashboard
  // adds or removes a step — ScrollTrigger caches measurements at creation.
  const stepCount = page.sections.length

  useEffect(() => {
    if (reduced || !listRef.current) return

    const ctx = gsap.context(() => {
      if (lineRef.current) {
        gsap.fromTo(
          lineRef.current,
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: 'none',
            scrollTrigger: { trigger: listRef.current, start: 'top center', end: 'bottom center', scrub: true },
          },
        )
      }

      gsap.utils.toArray<HTMLElement>('[data-step]', listRef.current!).forEach((item) => {
        gsap.fromTo(
          item,
          { opacity: 0.35, scale: 0.97 },
          {
            opacity: 1,
            scale: 1,
            ease: 'none',
            scrollTrigger: { trigger: item, start: 'top 78%', end: 'top 42%', scrub: true },
          },
        )
      })
    }, listRef)

    return () => ctx.revert()
  }, [reduced, stepCount])

  return (
    <div className="mx-auto max-w-3xl px-4 py-14">
      <ol ref={listRef} className="relative space-y-6 ps-12">
        {!reduced && (
          <div className="absolute inset-y-0 start-5 w-0.5 -translate-x-1/2 rounded-full bg-border rtl:translate-x-1/2">
            <div
              ref={lineRef}
              className="h-full w-full origin-top rounded-full bg-linear-to-b from-accent to-accent/40"
              style={{ transform: 'scaleY(0)' }}
            />
          </div>
        )}

        {page.sections.map((section, i) => {
          const Icon = resolveContentIcon(section.icon)
          const isHighlight = section.variant === 'highlight'

          return (
            <li
              key={section.id}
              data-step
              className={`relative rounded-2xl border p-6 sm:p-7 ${
                isHighlight ? 'border-accent/35 bg-accent/6' : 'border-border bg-card'
              }`}
            >
              {/* Numbered node sitting on the connecting line. */}
              <span className="absolute -start-12 top-6 flex size-10 -translate-x-1/2 items-center justify-center rounded-full bg-brand text-brand-foreground ring-4 ring-background rtl:translate-x-1/2">
                <Icon aria-hidden className="size-4 text-accent" />
              </span>

              <div className="flex items-baseline gap-2.5">
                <span className="font-heading text-xs text-accent-text tabular-nums">
                  {t('page.stepLabel', { number: i + 1 })}
                </span>
              </div>
              <h2 className="mt-1.5 text-balance font-heading text-lg text-foreground sm:text-xl">
                {isAr ? section.titleAr : section.titleEn}
              </h2>
              <p className="mt-3 leading-relaxed text-muted-foreground">
                {isAr ? section.bodyAr : section.bodyEn}
              </p>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
