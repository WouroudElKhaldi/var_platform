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

// Shared easing. A single curve across the app is what makes motion read as
// one system rather than a pile of independent effects — this is the "settle"
// curve (fast out, long tail) used for everything that enters or expands.
export const EASE_SETTLE = [0.22, 1, 0.36, 1] as const
// Slightly sharper, for things that respond to a pointer and must feel direct.
export const EASE_SNAP = [0.32, 0.72, 0, 1] as const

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

  /**
   * Larger-travel entrance for section-opening elements (headlines, hero
   * copy). Same curve as `reveal`, more distance, so the hierarchy of a page's
   * entrance matches the hierarchy of its type.
   */
  function riseIn(delay = 0) {
    if (reduced) {
      return {
        initial: { opacity: 0 },
        whileInView: { opacity: 1 },
        viewport: { once: true },
        transition: { duration: 0.01 },
      }
    }
    return {
      initial: { opacity: 0, y: 34, filter: 'blur(6px)' },
      whileInView: { opacity: 1, y: 0, filter: 'blur(0px)' },
      viewport: { once: true, margin: '-60px' },
      transition: { duration: 0.62, delay, ease: EASE_SETTLE },
    }
  }

  /**
   * Parent/child stagger. Spread `stagger()` on the container and
   * `staggerChild` on each item — Motion drives the delays from the parent, so
   * a list of any length needs no per-item delay arithmetic (and no MAX_STAGGER
   * cap to stop long lists accumulating absurd entrance times).
   */
  function stagger(step = 0.07, delayChildren = 0) {
    if (reduced) {
      return {
        initial: 'hidden' as const,
        whileInView: 'visible' as const,
        viewport: { once: true },
        variants: { hidden: {}, visible: { transition: { staggerChildren: 0, delayChildren: 0 } } },
      }
    }
    return {
      initial: 'hidden' as const,
      whileInView: 'visible' as const,
      viewport: { once: true, margin: '-50px' },
      variants: { hidden: {}, visible: { transition: { staggerChildren: step, delayChildren } } },
    }
  }

  const staggerChild = reduced
    ? { variants: { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { duration: 0.01 } } } }
    : {
        variants: {
          hidden: { opacity: 0, y: 18 },
          visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE_SETTLE } },
        },
      }

  /**
   * Pointer-driven lift for cards and tiles. Returned as whileHover/whileTap
   * props rather than CSS so the spring matches the rest of the system; under
   * reduced motion it returns nothing at all and the element stays put.
   */
  function lift(distance = 6) {
    if (reduced) return {}
    return {
      whileHover: { y: -distance, transition: { type: 'spring' as const, stiffness: 400, damping: 26 } },
      whileTap: { y: -distance / 3, transition: { duration: 0.1 } },
    }
  }

  /**
   * Attention spring for values that change in place (counters, status flips,
   * queue counts). Keyed re-mount drives it: change the `key` and it replays.
   */
  function pop(delay = 0) {
    if (reduced) {
      return { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.01 } }
    }
    return {
      initial: { opacity: 0, scale: 0.86 },
      animate: { opacity: 1, scale: 1 },
      transition: { type: 'spring' as const, stiffness: 460, damping: 24, delay },
    }
  }

  return { reduced, fade, reveal, riseIn, stagger, staggerChild, lift, pop }
}
