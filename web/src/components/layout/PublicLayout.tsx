import { useEffect } from 'react'
import { Outlet } from 'react-router-dom'
import Lenis from 'lenis'
import { useReducedMotion } from 'motion/react'
import { PublicHeader } from './PublicHeader'
import { PublicFooter } from './PublicFooter'
import { NewsTicker } from './NewsTicker'

// Smooth scroll is public-site-only per the motion spec — the dashboard is a
// work tool and stays native-scroll (see DashboardLayout, which doesn't use
// this). Disabled entirely under prefers-reduced-motion.
export function PublicLayout() {
  const reduced = useReducedMotion()

  useEffect(() => {
    if (reduced) return
    const lenis = new Lenis({ duration: 1.1 })
    let frame: number
    function raf(time: number) {
      lenis.raf(time)
      frame = requestAnimationFrame(raf)
    }
    frame = requestAnimationFrame(raf)
    return () => {
      cancelAnimationFrame(frame)
      lenis.destroy()
    }
  }, [reduced])

  return (
    <div className="flex min-h-svh flex-col">
      <NewsTicker />
      <PublicHeader />
      <main className="flex-1">
        <Outlet />
      </main>
      <PublicFooter />
    </div>
  )
}
