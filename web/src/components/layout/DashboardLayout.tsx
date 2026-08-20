import { Outlet } from 'react-router-dom'
import { DashboardSidebar } from './DashboardSidebar'
import { DashboardTopbar } from './DashboardTopbar'
import { ProtectedRoute } from '../auth/ProtectedRoute'

export function DashboardLayout() {
  return (
    <ProtectedRoute>
      <div className="flex h-svh overflow-hidden">
        <div className="hidden md:flex">
          <DashboardSidebar />
        </div>
        <div className="flex flex-1 flex-col overflow-hidden">
          <DashboardTopbar />
          <main className="flex-1 overflow-y-auto bg-muted/30 p-6">
            <Outlet />
          </main>
        </div>
      </div>
    </ProtectedRoute>
  )
}
