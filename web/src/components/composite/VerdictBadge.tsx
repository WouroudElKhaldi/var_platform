import { motion } from 'motion/react'
import { useTranslation } from 'react-i18next'
import { useMotionPreset } from '@/lib/motion-utils'
import type { Verdict } from '@/types'

// The signature moment of the site: a verdict "landing" like a stamp being
// pressed, once, the first time it enters view. Never replays (viewport
// once:true) and collapses to a plain static badge under reduced motion.
// Verdict colors are admin-editable, so this reads verdict.color directly
// rather than a fixed Tailwind class set.
export function VerdictBadge({ verdict }: { verdict: Verdict }) {
  const { i18n } = useTranslation()
  const { reduced } = useMotionPreset()
  const label = i18n.language === 'ar' ? verdict.labelAr : verdict.labelEn

  if (reduced) {
    return (
      <span
        className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium text-white"
        style={{ backgroundColor: verdict.color }}
      >
        {label}
      </span>
    )
  }

  return (
    <motion.span
      className="relative inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium text-white"
      style={{ backgroundColor: verdict.color }}
      initial={{ scale: 0.4, opacity: 0, rotate: -10 }}
      whileInView={{ scale: 1, opacity: 1, rotate: 0 }}
      viewport={{ once: true, amount: 0.8 }}
      transition={{ type: 'spring', stiffness: 420, damping: 22, mass: 0.6 }}
    >
      <motion.span
        aria-hidden
        className="absolute inset-0 rounded-full border-2"
        style={{ borderColor: verdict.color }}
        initial={{ scale: 1, opacity: 0.6 }}
        whileInView={{ scale: 1.7, opacity: 0 }}
        viewport={{ once: true, amount: 0.8 }}
        transition={{ duration: 0.45, ease: 'easeOut', delay: 0.05 }}
      />
      {label}
    </motion.span>
  )
}
