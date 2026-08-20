import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useReducedMotion } from 'motion/react'

gsap.registerPlugin(ScrollTrigger)

// The one named GSAP use case in the motion spec: a scroll-scrubbed
// step-by-step explainer. A connecting line fills as the reader scrolls
// through the list, and each step brightens into focus as it's reached.
// Fully skipped (static list, no JS) under prefers-reduced-motion.
export function MethodologyPage() {
  const { t } = useTranslation('static')
  const steps = [1, 2, 3, 4] as const
  const reduced = useReducedMotion()
  const listRef = useRef<HTMLOListElement>(null)
  const lineRef = useRef<HTMLDivElement>(null)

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
            scrollTrigger: {
              trigger: listRef.current,
              start: 'top center',
              end: 'bottom center',
              scrub: true,
            },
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
            scrollTrigger: {
              trigger: item,
              start: 'top 75%',
              end: 'top 40%',
              scrub: true,
            },
          },
        )
      })
    }, listRef)

    return () => ctx.revert()
  }, [reduced])

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-12">
      <div>
        <h1 className="font-heading text-3xl text-foreground">{t('methodology.title')}</h1>
        <p className="mt-2 text-muted-foreground">{t('methodology.intro')}</p>
      </div>
      <ol ref={listRef} className="relative space-y-6 ps-9">
        {!reduced && (
          <div className="absolute inset-y-0 start-3.5 w-px -translate-x-1/2 rtl:translate-x-1/2 bg-border">
            <div ref={lineRef} className="h-full w-full origin-top bg-primary" style={{ transform: 'scaleY(0)' }} />
          </div>
        )}
        {steps.map((n) => (
          <li key={n} data-step className="relative rounded-lg border border-border bg-card p-5">
            <span className="absolute -start-9 top-5 flex size-6 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
              {n}
            </span>
            <h2 className="mb-1 font-semibold text-primary">{t(`methodology.step${n}Title`)}</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">{t(`methodology.step${n}Body`)}</p>
          </li>
        ))}
      </ol>
    </div>
  )
}
