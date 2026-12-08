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
    <div className="relative min-h-[calc(100vh-70px)] bg-[#08090c] bg-tech-grid py-14 sm:py-20">
      <div className="pointer-events-none absolute -top-32 left-1/2 h-80 w-[560px] -translate-x-1/2 rounded-full bg-[#b8ff29]/10 blur-[130px]" />

      <div className="relative mx-auto max-w-md px-4 sm:px-6">
        <div className="mb-6">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold tracking-wider text-zinc-400 uppercase transition hover:text-[#b8ff29]"
          >
            ← Back to Command Home
          </Link>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0d0f14] p-6 shadow-[0_0_80px_rgba(0,0,0,0.75)] sm:p-8">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[11px] font-bold tracking-widest text-[#b8ff29] uppercase">
              Firebase Auth // Student Access
            </span>
            <span className="rounded border border-white/10 bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] text-zinc-400 uppercase">
              {isConfigured ? 'SDK Ready' : 'Missing .env'}
            </span>
          </div>

          <h1 className="mt-3 text-2xl font-black tracking-tight text-white uppercase sm:text-3xl">
            {isRegister ? 'Create Student Account' : 'Student Sign In'}
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-zinc-400 sm:text-sm">
            {redirectedFromProtected
              ? 'Sign in or register to report campus maintenance issues.'
              : isRegister
                ? 'Register with your email and password to submit campus complaints.'
                : 'Sign in with your registered email and password to continue.'}
          </p>

          {/* Mode Tabs */}
          <div className="mt-6 grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-[#08090c] p-1">
            <Link
              to="/login"
              state={location.state}
              className={`rounded-lg py-2 text-center font-mono text-xs font-bold tracking-wider uppercase transition ${
                !isRegister
                  ? 'bg-[#b8ff29] text-black'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Login
            </Link>
            <Link
              to="/register"
              state={location.state}
              className={`rounded-lg py-2 text-center font-mono text-xs font-bold tracking-wider uppercase transition ${
                isRegister
                  ? 'bg-[#b8ff29] text-black'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Register
            </Link>
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            {isRegister && (
              <div>
                <label
                  htmlFor="authFullName"
                  className="block text-xs font-semibold tracking-wide text-zinc-200 uppercase"
                >
                  Full Name <span className="text-[#b8ff29]">*</span>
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
                  className="mt-2 w-full rounded-xl border border-white/15 bg-[#08090c] px-4 py-3 text-sm text-white placeholder-zinc-600 transition focus:border-[#b8ff29] focus:outline-none"
                />
                {errors.fullName && (
                  <p className="mt-1.5 font-mono text-xs text-rose-400">
                    {errors.fullName}
                  </p>
                )}
              </div>
            )}

            <div>
              <label
                htmlFor="authEmail"
                className="block text-xs font-semibold tracking-wide text-zinc-200 uppercase"
              >
                Email Address <span className="text-[#b8ff29]">*</span>
              </label>
              <input
                id="authEmail"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={(e) => handleFieldChange('email', e.target.value)}
                placeholder="student@campus.edu"
                aria-invalid={Boolean(errors.email)}
                className="mt-2 w-full rounded-xl border border-white/15 bg-[#08090c] px-4 py-3 text-sm text-white placeholder-zinc-600 transition focus:border-[#b8ff29] focus:outline-none"
              />
              {errors.email && (
                <p className="mt-1.5 font-mono text-xs text-rose-400">
                  {errors.email}
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="authPassword"
                  className="block text-xs font-semibold tracking-wide text-zinc-200 uppercase"
                >
                  Password <span className="text-[#b8ff29]">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="cursor-pointer font-mono text-[11px] text-zinc-400 hover:text-[#b8ff29]"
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
                className="mt-2 w-full rounded-xl border border-white/15 bg-[#08090c] px-4 py-3 text-sm text-white placeholder-zinc-600 transition focus:border-[#b8ff29] focus:outline-none"
              />
              {errors.password && (
                <p className="mt-1.5 font-mono text-xs text-rose-400">
                  {errors.password}
                </p>
              )}
            </div>

            {isRegister && (
              <div>
                <label
                  htmlFor="authConfirmPassword"
                  className="block text-xs font-semibold tracking-wide text-zinc-200 uppercase"
                >
                  Confirm Password <span className="text-[#b8ff29]">*</span>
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
                  className="mt-2 w-full rounded-xl border border-white/15 bg-[#08090c] px-4 py-3 text-sm text-white placeholder-zinc-600 transition focus:border-[#b8ff29] focus:outline-none"
                />
                {errors.confirmPassword && (
                  <p className="mt-1.5 font-mono text-xs text-rose-400">
                    {errors.confirmPassword}
                  </p>
                )}
              </div>
            )}

            {authError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 font-mono text-xs text-rose-300"
              >
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting || loading}
              className="mt-2 w-full cursor-pointer rounded-xl bg-[#b8ff29] px-6 py-3.5 text-sm font-extrabold tracking-wide text-black uppercase shadow-[0_0_24px_rgba(184,255,41,0.3)] transition hover:bg-[#c8ff57] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting
                ? isRegister
                  ? 'Creating Account...'
                  : 'Signing In...'
                : isRegister
                  ? 'Create Student Account →'
                  : 'Sign In →'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
