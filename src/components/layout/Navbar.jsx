import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useTheme } from '../../hooks/useTheme'
import { logoutStudent } from '../../services/authService'

function SunIcon({ className = 'h-3.5 w-3.5' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </svg>
  )
}

function MoonIcon({ className = 'h-3.5 w-3.5' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
    </svg>
  )
}

export default function Navbar() {
  const { user, loading, isAdmin, adminLoading } = useAuth()
  const { isDark, toggleTheme } = useTheme()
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
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-card)] transition-colors duration-200">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] text-xs font-bold text-white transition-colors duration-200">
            CF
          </span>
          <div className="flex flex-col">
            <span className="text-sm font-bold tracking-tight text-[var(--text-primary)]">
              CampusFix{' '}
              <span className="text-[var(--accent)] dark:text-[var(--accent)]">
                AI
              </span>
            </span>
            <span className="hidden text-[11px] text-[var(--text-muted)] sm:block">
              Campus Maintenance Portal
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-3 text-xs font-medium text-[var(--text-secondary)] md:flex lg:gap-4 lg:text-sm">
          <a
            href="/#how-it-works"
            className="transition hover:text-[var(--accent)] dark:hover:text-[var(--accent)]"
          >
            How It Works
          </a>
          <a
            href="/#features"
            className="transition hover:text-[var(--accent)] dark:hover:text-[var(--accent)]"
          >
            Features
          </a>
          <a
            href="/#ai-workflow"
            className="transition hover:text-[var(--accent)] dark:hover:text-[var(--accent)]"
          >
            AI Triage
          </a>
          {!loading && user && !adminLoading && !isAdmin && (
            <>
              <Link
                to="/dashboard"
                className="hidden transition hover:text-[var(--accent)] dark:hover:text-[var(--accent)] lg:inline-flex"
              >
                Dashboard
              </Link>
              <Link
                to="/dashboard#my-complaints"
                className="hidden transition hover:text-[var(--accent)] dark:hover:text-[var(--accent)] lg:inline-flex"
              >
                My Complaints
              </Link>
            </>
          )}
        </nav>

        <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-2.5">
          {/* Light / Dark Mode Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-pressed={isDark}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-input)] bg-[var(--bg-subtle)] p-1 text-[var(--text-muted)] transition-colors duration-200 hover:border-[var(--accent)]"
          >
            <span
              className={`rounded-md p-1 transition-colors duration-200 ${
                !isDark
                  ? 'bg-[var(--bg-card)] text-[var(--accent)]'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              <SunIcon />
            </span>
            <span
              className={`rounded-md p-1 transition-colors duration-200 ${
                isDark
                  ? 'bg-[var(--bg-card)] text-[var(--accent)]'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              <MoonIcon />
            </span>
          </button>

          {!loading && user ? (
            <>
              <span
                title={user.email || ''}
                className="hidden max-w-[175px] items-center gap-2 truncate rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] sm:inline-flex"
              >
                <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-600 dark:bg-emerald-400" />
                <span className="truncate">
                  {user.displayName || user.email}
                </span>
              </span>
              {!adminLoading && !isAdmin && (
                <>
                  <Link
                    to="/dashboard"
                    className="rounded-lg border border-[var(--border-input)] bg-[var(--bg-card)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] transition-colors duration-200 hover:bg-[var(--bg-subtle)] lg:hidden"
                  >
                    Dashboard
                  </Link>
                  <Link
                    to="/dashboard#my-complaints"
                    className="rounded-lg border border-[var(--border-input)] bg-[var(--bg-card)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] transition-colors duration-200 hover:bg-[var(--bg-subtle)] lg:hidden"
                  >
                    My Complaints
                  </Link>
                </>
              )}
              {!adminLoading && isAdmin && (
                <Link
                  to="/admin"
                  className="rounded-lg border border-[var(--accent-border)] bg-[var(--accent-tint)] px-3.5 py-2 text-xs font-medium text-[var(--accent)] transition-colors duration-200 hover:opacity-90 dark:text-[var(--accent)]"
                >
                  Admin
                </Link>
              )}
              <Link
                to="/report"
                className="rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-medium text-white transition-colors duration-200 hover:bg-[var(--accent-hover)]"
              >
                Report Issue
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="cursor-pointer rounded-lg border border-[var(--border-input)] bg-[var(--bg-card)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] transition-colors duration-200 hover:bg-[var(--bg-subtle)] disabled:opacity-50"
              >
                {isLoggingOut ? '...' : 'Logout'}
              </button>
            </>
          ) : (
            <>
              {!loading && (
                <Link
                  to="/login"
                  className="rounded-lg border border-[var(--border-input)] bg-[var(--bg-card)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] transition-colors duration-200 hover:bg-[var(--bg-subtle)]"
                >
                  Sign In
                </Link>
              )}
              <Link
                to="/report"
                className="rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-medium text-white transition-colors duration-200 hover:bg-[var(--accent-hover)]"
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
