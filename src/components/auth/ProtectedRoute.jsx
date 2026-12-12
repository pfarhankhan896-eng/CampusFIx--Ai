import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'

/**
 * Route guard for student-only pages.
 * Waits for Firebase's persisted session check before deciding to redirect.
 */
export default function ProtectedRoute({ children, studentOnly = false }) {
  const { user, loading, isAdmin, adminLoading } = useAuth()
  const location = useLocation()

  if (loading || (studentOnly && adminLoading)) {
    return (
      <div className="flex min-h-[calc(100vh-64px)] items-center justify-center bg-[var(--bg-app)] px-4 transition-colors duration-200">
        <div className="flex items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-5 py-3 text-sm font-medium text-[var(--text-secondary)]">
          <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
          {studentOnly ? 'Verifying student access...' : 'Verifying student session...'}
        </div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (studentOnly && isAdmin) {
    return <Navigate to="/admin" replace />
  }

  return children
}
