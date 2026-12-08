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
      <div className="flex min-h-[calc(100vh-70px)] items-center justify-center bg-[#08090c] bg-tech-grid px-4">
        <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#0d0f14] px-5 py-3.5 font-mono text-xs tracking-wider text-zinc-300 uppercase">
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#b8ff29] shadow-[0_0_10px_#b8ff29]" />
          Verifying Admin Authorization...
        </div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (!isAdmin) {
    return (
      <main className="flex min-h-[calc(100vh-70px)] items-center justify-center bg-[#08090c] bg-tech-grid px-4 py-16">
        <div className="w-full max-w-lg rounded-2xl border border-rose-500/35 bg-[#0d0f14] p-7 text-center shadow-[0_0_70px_rgba(244,63,94,0.08)] sm:p-9">
          <span className="inline-flex items-center gap-2 rounded-full border border-rose-500/40 bg-rose-500/10 px-3 py-1 font-mono text-[11px] font-bold tracking-widest text-rose-300 uppercase">
            403 // Admin Access Required
          </span>
          <h1 className="mt-4 text-2xl font-black tracking-tight text-white uppercase sm:text-3xl">
            Restricted Operations Console
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-zinc-400">
            Your signed-in account ({user.email}) does not have admin
            privileges. Admin access is granted strictly via trusted Firebase
            custom claims or the server-protected <code>admins</code> allowlist.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              to="/"
              className="rounded-xl border border-white/15 bg-white/[0.03] px-5 py-2.5 text-xs font-bold tracking-wider text-zinc-200 uppercase transition hover:border-white/30 hover:text-white"
            >
              ← Command Home
            </Link>
            <Link
              to="/report"
              className="rounded-xl bg-[#b8ff29] px-5 py-2.5 text-xs font-extrabold tracking-wider text-black uppercase transition hover:bg-[#c8ff57]"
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
