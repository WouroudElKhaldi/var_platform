import { useTranslation } from 'react-i18next'
import { motion } from 'motion/react'
import { resolveContentIcon } from '@/components/composite/iconMap'
import { useMotionPreset } from '@/lib/motion-utils'
import type { StaticPage } from '@/types'

/**
 * Shared masthead for every About-menu page. These pages previously opened
 * with a bare `<h1>` on white, which is what made them feel like unfinished
 * documents; the navy band, dot texture and gold bloom tie them to the
 * homepage hero so they read as part of the same site.
 */
export function StaticPageHero({ page }: { page: StaticPage }) {
  const { i18n, t } = useTranslation('static')
  const isAr = i18n.language === 'ar'
  const { fade } = useMotionPreset()
  const Icon = resolveContentIcon(page.icon)

  const eyebrow = isAr ? page.eyebrowAr : page.eyebrowEn
  const title = isAr ? page.titleAr : page.titleEn
  const intro = isAr ? page.introAr : page.introEn

  return (
    <section className="surface-dots surface-dots-lg relative overflow-hidden border-b border-border bg-brand text-brand-foreground">
      <div aria-hidden className="bloom bloom-drift -top-40 size-120 -inset-e-32" style={{ opacity: 0.18 }} />

      <div className="relative z-10 mx-auto max-w-4xl px-4 py-16 sm:py-20">
        <motion.div {...fade(0)} className="flex items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent ring-1 ring-accent/25">
            <Icon aria-hidden className="size-5" />
          </span>
          {eyebrow && (
            <p className="text-xs font-semibold tracking-[0.16em] text-accent uppercase">{eyebrow}</p>
          )}
        </motion.div>

        <motion.h1
          {...fade(0.08)}
          className="mt-5 text-balance font-heading text-3xl leading-tight text-brand-foreground sm:text-4xl lg:text-5xl"
        >
          {title}
        </motion.h1>

        {intro && (
          <motion.p {...fade(0.14)} className="mt-5 max-w-2xl text-base leading-relaxed text-brand-foreground/75 sm:text-lg">
            {intro}
          </motion.p>
        )}

        <motion.p {...fade(0.2)} className="mt-8 text-xs text-brand-foreground/50">
          {t('page.lastUpdated', {
            date: new Date(page.updatedAt).toLocaleDateString(isAr ? 'ar' : 'en', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            }),
          })}
        </motion.p>
      </div>
    </section>
  )
}
