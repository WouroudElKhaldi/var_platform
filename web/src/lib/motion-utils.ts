import { useReducedMotion } from 'motion/react'

/**
 * Every signature moment in this app should be built from this, not raw
 * Motion props — it guarantees the "instant appearance, no transform/stagger"
 * reduced-motion fallback the motion spec requires, without each call site
 * having to remember to branch on useReducedMotion() itself.
 *
 * `full` is the real animation (hidden/visible variants, or any
 * initial/animate/transition triple). When the user prefers reduced motion,
 * everything collapses to an instant opacity swap with no transform, no
 * stagger, no delay.
 */
export function useMotionPreset() {
  const reduced = useReducedMotion()

  function fade(delay = 0) {
    if (reduced) {
      return { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.01 } }
    }
    return { initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.35, delay } }
  }

  /** For whileInView-triggered reveals (hero cards, verdict badges, stat widgets). */
  function reveal(delay = 0) {
    if (reduced) {
      return {
        initial: { opacity: 0 },
        whileInView: { opacity: 1 },
        viewport: { once: true },
        transition: { duration: 0.01 },
      }
    }
    return {
      initial: { opacity: 0, y: 14 },
      whileInView: { opacity: 1, y: 0 },
      viewport: { once: true, margin: '-40px' },
      transition: { duration: 0.4, delay, ease: 'easeOut' as const },
    }
  }

  return { reduced, fade, reveal }
}
