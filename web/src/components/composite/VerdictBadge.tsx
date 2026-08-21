import { motion } from 'motion/react'
import { useTranslation } from 'react-i18next'
import { useMotionPreset } from '@/lib/motion-utils'
import { readableTextOn } from '@/lib/contrast'
import type { Verdict } from '@/types'

// The signature moment of the site: a verdict "landing" like a stamp being
// pressed, once, the first time it enters view. Never replays (viewport
// once:true) and collapses to a plain static badge under reduced motion.
//
// Verdict colors are admin-editable, so this reads verdict.color directly
// rather than a fixed Tailwind class set — and for the same reason the label
// color is computed from that background instead of being hardcoded white.
// White failed 4.5:1 on 7 of the 13 seeded verdicts ("Misleading" at 2.03:1
// was effectively unreadable); readableTextOn() picks the better ink for
// whatever color is in the data now or later. See lib/contrast.ts.
export function VerdictBadge({ verdict, size = 'sm' }: { verdict: Verdict; size?: 'sm' | 'lg' }) {
  const { i18n } = useTranslation()
  const { reduced } = useMotionPreset()
  const label = i18n.language === 'ar' ? verdict.labelAr : verdict.labelEn
  const ink = readableTextOn(verdict.color)

  const sizing = size === 'lg' ? 'px-3.5 py-1 text-sm' : 'px-2.5 py-0.5 text-xs'
  const shared = `relative inline-flex items-center gap-1.5 rounded-full font-semibold tracking-wide ${sizing}`

  if (reduced) {
    return (
      <span className={shared} style={{ backgroundColor: verdict.color, color: ink }}>
        {label}
      </span>
    )
  }

  return (
    <motion.span
      className={shared}
      style={{ backgroundColor: verdict.color, color: ink }}
      initial={{ scale: 0.4, opacity: 0, rotate: -10 }}
      whileInView={{ scale: 1, opacity: 1, rotate: 0 }}
      viewport={{ once: true, amount: 0.8 }}
      transition={{ type: 'spring', stiffness: 420, damping: 22, mass: 0.6 }}
    >
      {/* Impact ring — expands and fades as the stamp lands. */}
      <motion.span
        aria-hidden
        className="absolute inset-0 rounded-full border-2"
        style={{ borderColor: verdict.color }}
        initial={{ scale: 1, opacity: 0.6 }}
        whileInView={{ scale: 1.7, opacity: 0 }}
        viewport={{ once: true, amount: 0.8 }}
        transition={{ duration: 0.45, ease: 'easeOut', delay: 0.05 }}
      />
      {/* A second, slower ring gives the stamp weight — it reads as an impact
          rather than a single expanding outline. */}
      <motion.span
        aria-hidden
        className="absolute inset-0 rounded-full border"
        style={{ borderColor: verdict.color }}
        initial={{ scale: 1, opacity: 0.45 }}
        whileInView={{ scale: 2.3, opacity: 0 }}
        viewport={{ once: true, amount: 0.8 }}
        transition={{ duration: 0.7, ease: 'easeOut', delay: 0.12 }}
      />
      <span
        aria-hidden
        className="size-1.5 rounded-full"
        style={{ backgroundColor: ink, opacity: 0.55 }}
      />
      {label}
    </motion.span>
  )
}
