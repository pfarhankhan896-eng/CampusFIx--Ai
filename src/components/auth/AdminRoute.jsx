import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'

/**
 * Route guard for admin-only pages.
 * Waits for both Auth session hydration and trusted admin verification.
 */
export default function AdminRoute({ children }) {
  const { user, loading, isAdmin, adminLoading } = useAuth()
  const location = useLocation()

  if (loading || adminLoading) {
    return (
      <div className="flex min-h-[calc(100vh-64px)] items-center justify-center bg-[var(--bg-app)] px-4 transition-colors duration-200">
        <div className="flex items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-5 py-3 text-sm font-medium text-[var(--text-secondary)]">
          <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
          Verifying admin access...
        </div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (!isAdmin) {
    return (
      <main className="flex min-h-[calc(100vh-64px)] items-center justify-center bg-[var(--bg-app)] px-4 py-12 transition-colors duration-200">
        <div className="w-full max-w-lg rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 text-center sm:p-8">
          <span className="inline-flex items-center rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-medium text-rose-700 dark:border-rose-700/60 dark:bg-rose-950/50 dark:text-rose-200">
            403 — Admin Access Required
          </span>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Restricted Operations Console
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
            Your signed-in account ({user.email}) does not have admin
            privileges. Admin access is granted strictly via trusted Firebase
            custom claims or the server-protected{' '}
            <code className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-xs text-[var(--text-primary)]">
              admins
            </code>{' '}
            allowlist.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to="/"
              className="rounded-lg border border-[var(--border-input)] bg-[var(--bg-card)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] transition-colors duration-200 hover:bg-[var(--bg-subtle)]"
            >
              ← Back to Home
            </Link>
            <Link
              to="/report"
              className="rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-white transition-colors duration-200 hover:bg-[var(--accent-hover)]"
            >
              Student Report Page
            </Link>
          </div>
        </div>
      </main>
    )
  }

  return children
}
