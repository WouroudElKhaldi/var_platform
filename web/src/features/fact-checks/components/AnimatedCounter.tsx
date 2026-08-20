import { useEffect, useRef, useState } from 'react'
import { useInView } from 'motion/react'
import { useMotionPreset } from '@/lib/motion-utils'

// Counts up once, the first time it scrolls into view — not on every mount,
// so it doesn't replay when the widget merely re-renders.
export function AnimatedCounter({ value, durationMs = 900 }: { value: number; durationMs?: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, margin: '-40px' })
  const { reduced } = useMotionPreset()
  const [display, setDisplay] = useState(0)

  useEffect(() => {
    if (!inView) return
    if (reduced) {
      setDisplay(value)
      return
    }
    let start: number | null = null
    let frame: number
    function step(timestamp: number) {
      if (start === null) start = timestamp
      const progress = Math.min((timestamp - start) / durationMs, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplay(Math.round(eased * value))
      if (progress < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [inView, value, durationMs, reduced])

  return (
    <span>
      {/* The animating digits are decorative — assistive tech shouldn't hear every
          intermediate frame. The real value is announced once, statically, via the
          visually-hidden span below. */}
      <span ref={ref} aria-hidden="true">
        {display.toLocaleString()}
      </span>
      <span className="sr-only">{value.toLocaleString()}</span>
    </span>
  )
}
