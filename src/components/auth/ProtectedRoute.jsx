import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'

/**
 * Route guard for student-only pages.
 * Waits for Firebase's persisted session check before deciding to redirect.
 */
export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="flex min-h-[calc(100vh-70px)] items-center justify-center bg-[#08090c] bg-tech-grid px-4">
        <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#0d0f14] px-5 py-3.5 font-mono text-xs tracking-wider text-zinc-300 uppercase">
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#b8ff29] shadow-[0_0_10px_#b8ff29]" />
          Verifying Student Session...
        </div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return children
}
