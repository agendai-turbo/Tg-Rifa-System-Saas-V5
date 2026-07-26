import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'

interface ProtectedRouteProps {
  children: React.ReactNode
  requireSuperAdmin?: boolean
}

export function ProtectedRoute({ children, requireSuperAdmin }: ProtectedRouteProps) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  const isSuperAdminRoute = requireSuperAdmin || location.pathname.startsWith('/superadmin')

  if (!user) {
    if (isSuperAdminRoute) {
      return <Navigate to="/superadmin/login" replace />
    }
    return <Navigate to="/admin/login" replace />
  }

  if (isSuperAdminRoute) {
    const role = (user as any)?.app_metadata?.role
    if (role !== 'super_admin') {
      return <Navigate to="/admin/login" replace />
    }
  }

  return <>{children}</>
}

