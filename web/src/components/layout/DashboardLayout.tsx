import { Outlet, useLocation } from 'react-router-dom'
import { motion } from 'motion/react'
import { DashboardSidebar } from './DashboardSidebar'
import { DashboardTopbar } from './DashboardTopbar'
import { ProtectedRoute } from '../auth/ProtectedRoute'
import { useMotionPreset } from '@/lib/motion-utils'

export function DashboardLayout() {
  const location = useLocation()
  const { reduced } = useMotionPreset()

  return (
    <ProtectedRoute>
      <div className="flex h-svh overflow-hidden">
        <div className="hidden md:flex">
          <DashboardSidebar />
        </div>
        <div className="flex flex-1 flex-col overflow-hidden">
          <DashboardTopbar />
          <main className="flex-1 overflow-y-auto bg-muted/30 p-6">
            {/* Short, low-travel page transition keyed on the route. Deliberately
                subtle — the dashboard is a work tool, and anything longer than
                this gets tiresome by the twentieth navigation of a shift. It
                exists so moving between sections reads as a transition rather
                than a hard cut. Skipped entirely under reduced motion. */}
            <motion.div
              key={location.pathname}
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
              animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
              transition={reduced ? { duration: 0.01 } : { duration: 0.22, ease: 'easeOut' }}
            >
              <Outlet />
            </motion.div>
          </main>
        </div>
      </div>
    </ProtectedRoute>
  )
}
