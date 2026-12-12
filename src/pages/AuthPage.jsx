import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import {
  getAuthErrorMessage,
  loginStudent,
  registerStudent,
} from '../services/authService'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validateAuthForm(values, isRegister) {
  const errors = {}

  if (isRegister) {
    if (!values.fullName.trim() || values.fullName.trim().length < 2) {
      errors.fullName = 'Enter your full name (at least 2 characters).'
    }
  }

  if (!values.email.trim()) {
    errors.email = 'Email address is required.'
  } else if (!EMAIL_REGEX.test(values.email.trim())) {
    errors.email = 'Enter a valid email address.'
  }

  if (!values.password) {
    errors.password = 'Password is required.'
  } else if (values.password.length < 6) {
    errors.password = 'Password must be at least 6 characters.'
  }

  if (isRegister) {
    if (!values.confirmPassword) {
      errors.confirmPassword = 'Please confirm your password.'
    } else if (values.confirmPassword !== values.password) {
      errors.confirmPassword = 'Passwords do not match.'
    }
  }

  return errors
}

export default function AuthPage({ mode = 'login' }) {
  const isRegister = mode === 'register'
  const { user, loading, isConfigured, refreshAuthUser } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const redirectTo = location.state?.from?.pathname || '/report'
  const redirectedFromProtected = Boolean(location.state?.from)

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [errors, setErrors] = useState({})
  const [authError, setAuthError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (!loading && user) {
    return <Navigate to={redirectTo} replace />
  }

  const handleFieldChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next[field]
        return next
      })
    }
    if (authError) setAuthError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setAuthError('')

    const validationErrors = validateAuthForm(form, isRegister)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    setIsSubmitting(true)
    try {
      if (isRegister) {
        await registerStudent({
          fullName: form.fullName,
          email: form.email,
          password: form.password,
        })
        refreshAuthUser()
      } else {
        await loginStudent({
          email: form.email,
          password: form.password,
        })
      }
      navigate(redirectTo, { replace: true })
    } catch (error) {
      setAuthError(getAuthErrorMessage(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-[calc(100vh-64px)] bg-[var(--bg-app)] py-10 transition-colors duration-200 sm:py-12">
      <div className="mx-auto max-w-md px-4 sm:px-6">
        <div className="mb-4">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:text-[var(--accent)] dark:hover:text-[var(--accent)]"
          >
            ← Back to Home
          </Link>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 transition-colors duration-200 sm:p-7">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[var(--accent)] dark:text-[var(--accent)]">
              Student Portal Access
            </span>
            <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
              {isConfigured ? 'Firebase Ready' : 'Missing .env'}
            </span>
          </div>

          <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            {isRegister ? 'Create Student Account' : 'Sign In'}
          </h1>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
            {redirectedFromProtected
              ? 'Sign in or register to submit and view campus maintenance requests.'
              : isRegister
                ? 'Register with your email and password to report campus issues.'
                : 'Sign in with your registered email and password to continue.'}
          </p>

          {/* Mode Switcher */}
          <div className="mt-5 grid grid-cols-2 gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] p-1">
            <Link
              to="/login"
              state={location.state}
              className={`rounded-md py-2 text-center text-xs font-medium transition-colors duration-200 ${
                !isRegister
                  ? 'border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Sign In
            </Link>
            <Link
              to="/register"
              state={location.state}
              className={`rounded-md py-2 text-center text-xs font-medium transition-colors duration-200 ${
                isRegister
                  ? 'border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Register
            </Link>
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
            {isRegister && (
              <div>
                <label
                  htmlFor="authFullName"
                  className="block text-xs font-semibold text-[var(--text-secondary)]"
                >
                  Full Name{' '}
                  <span className="text-[var(--accent)] dark:text-[var(--accent)]">
                    *
                  </span>
                </label>
                <input
                  id="authFullName"
                  type="text"
                  autoComplete="name"
                  value={form.fullName}
                  onChange={(e) =>
                    handleFieldChange('fullName', e.target.value)
                  }
                  placeholder="e.g. Aarav Sharma"
                  aria-invalid={Boolean(errors.fullName)}
                  className="mt-1.5 w-full rounded-lg border border-[var(--border-input)] bg-[var(--bg-card)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] transition-colors duration-200 focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20 focus:outline-none"
                />
                {errors.fullName && (
                  <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                    {errors.fullName}
                  </p>
                )}
              </div>
            )}

            <div>
              <label
                htmlFor="authEmail"
                className="block text-xs font-semibold text-[var(--text-secondary)]"
              >
                Email Address{' '}
                <span className="text-[var(--accent)] dark:text-[var(--accent)]">
                  *
                </span>
              </label>
              <input
                id="authEmail"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={(e) => handleFieldChange('email', e.target.value)}
                placeholder="student@campus.edu"
                aria-invalid={Boolean(errors.email)}
                className="mt-1.5 w-full rounded-lg border border-[var(--border-input)] bg-[var(--bg-card)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] transition-colors duration-200 focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20 focus:outline-none"
              />
              {errors.email && (
                <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                  {errors.email}
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="authPassword"
                  className="block text-xs font-semibold text-[var(--text-secondary)]"
                >
                  Password{' '}
                  <span className="text-[var(--accent)] dark:text-[var(--accent)]">
                    *
                  </span>
                </label>
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="cursor-pointer text-xs font-medium text-[var(--text-muted)] hover:text-[var(--accent)] dark:hover:text-[var(--accent)]"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              <input
                id="authPassword"
                type={showPassword ? 'text' : 'password'}
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                value={form.password}
                onChange={(e) => handleFieldChange('password', e.target.value)}
                placeholder="Minimum 6 characters"
                aria-invalid={Boolean(errors.password)}
                className="mt-1.5 w-full rounded-lg border border-[var(--border-input)] bg-[var(--bg-card)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] transition-colors duration-200 focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20 focus:outline-none"
              />
              {errors.password && (
                <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                  {errors.password}
                </p>
              )}
            </div>

            {isRegister && (
              <div>
                <label
                  htmlFor="authConfirmPassword"
                  className="block text-xs font-semibold text-[var(--text-secondary)]"
                >
                  Confirm Password{' '}
                  <span className="text-[var(--accent)] dark:text-[var(--accent)]">
                    *
                  </span>
                </label>
                <input
                  id="authConfirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={form.confirmPassword}
                  onChange={(e) =>
                    handleFieldChange('confirmPassword', e.target.value)
                  }
                  placeholder="Re-enter password"
                  aria-invalid={Boolean(errors.confirmPassword)}
                  className="mt-1.5 w-full rounded-lg border border-[var(--border-input)] bg-[var(--bg-card)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] transition-colors duration-200 focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20 focus:outline-none"
                />
                {errors.confirmPassword && (
                  <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                    {errors.confirmPassword}
                  </p>
                )}
              </div>
            )}

            {authError && (
              <div
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-700/60 dark:bg-rose-950/50 dark:text-rose-200"
              >
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting || loading}
              className="mt-2 w-full cursor-pointer rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-white transition-colors duration-200 hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting
                ? isRegister
                  ? 'Creating Account...'
                  : 'Signing In...'
                : isRegister
                  ? 'Create Student Account'
                  : 'Sign In'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
