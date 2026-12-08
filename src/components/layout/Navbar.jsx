import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { logoutStudent } from '../../services/authService'

export default function Navbar() {
  const { user, loading, isAdmin, adminLoading } = useAuth()
  const navigate = useNavigate()
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  const handleLogout = async () => {
    setIsLoggingOut(true)
    try {
      await logoutStudent()
      navigate('/')
    } finally {
      setIsLoggingOut(false)
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#08090c]/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link to="/" className="group flex items-center gap-3">
          <span className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-[#b8ff29]/40 bg-[#b8ff29]/10 font-mono text-xs font-bold tracking-tighter text-[#b8ff29] shadow-[0_0_20px_rgba(184,255,41,0.2)] transition group-hover:shadow-[0_0_28px_rgba(184,255,41,0.38)]">
            CF
          </span>
          <div className="flex flex-col">
            <span className="text-sm font-bold tracking-wider text-white uppercase">
              CampusFix<span className="text-[#b8ff29]">.AI</span>
            </span>
            <span className="font-mono text-[10px] tracking-widest text-zinc-500 uppercase">
              Ops Telemetry v1.0
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-8 text-xs font-medium tracking-widest text-zinc-400 uppercase md:flex">
          <a href="/#how-it-works" className="transition hover:text-[#b8ff29]">
            How It Works
          </a>
          <a href="/#features" className="transition hover:text-[#b8ff29]">
            Capabilities
          </a>
          <a href="/#ai-workflow" className="transition hover:text-[#b8ff29]">
            AI Engine
          </a>
        </nav>

        <div className="flex items-center gap-2.5 sm:gap-3">
          {!loading && user ? (
            <>
              <span
                title={user.email || ''}
                className="hidden max-w-[170px] items-center gap-2 truncate rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 font-mono text-[11px] text-zinc-300 sm:inline-flex"
              >
                <span className="h-2 w-2 shrink-0 rounded-full bg-[#b8ff29] shadow-[0_0_8px_#b8ff29]" />
                <span className="truncate">
                  {user.displayName || user.email}
                </span>
              </span>
              {!adminLoading && isAdmin && (
                <Link
                  to="/admin"
                  className="rounded-lg border border-[#b8ff29]/40 bg-[#b8ff29]/10 px-3 py-2 font-mono text-[11px] font-bold tracking-wider text-[#b8ff29] uppercase transition hover:bg-[#b8ff29]/20"
                >
                  Admin
                </Link>
              )}
              <Link
                to="/report"
                className="rounded-lg bg-[#b8ff29] px-3.5 py-2 text-xs font-bold tracking-wide text-black uppercase shadow-[0_0_20px_rgba(184,255,41,0.28)] transition hover:bg-[#c8ff57] hover:shadow-[0_0_28px_rgba(184,255,41,0.45)]"
              >
                Report Issue
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="cursor-pointer rounded-lg border border-white/15 bg-white/[0.03] px-3 py-2 font-mono text-[11px] font-semibold tracking-wider text-zinc-300 uppercase transition hover:border-rose-400/50 hover:text-rose-300 disabled:opacity-50"
              >
                {isLoggingOut ? '...' : 'Logout'}
              </button>
            </>
          ) : (
            <>
              <span className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 font-mono text-[11px] text-zinc-400 lg:inline-flex">
                <span className="h-2 w-2 rounded-full bg-[#b8ff29] shadow-[0_0_8px_#b8ff29]" />
                SYSTEM READY
              </span>
              {!loading && (
                <Link
                  to="/login"
                  className="rounded-lg border border-white/15 bg-white/[0.03] px-3.5 py-2 text-xs font-bold tracking-wide text-zinc-200 uppercase transition hover:border-[#b8ff29]/50 hover:text-[#b8ff29]"
                >
                  Login
                </Link>
              )}
              <Link
                to="/report"
                className="rounded-lg bg-[#b8ff29] px-3.5 py-2 text-xs font-bold tracking-wide text-black uppercase shadow-[0_0_20px_rgba(184,255,41,0.28)] transition hover:bg-[#c8ff57] hover:shadow-[0_0_28px_rgba(184,255,41,0.45)]"
              >
                Report Issue
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
