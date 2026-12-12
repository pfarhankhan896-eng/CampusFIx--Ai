import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <main className="mx-auto flex max-w-2xl flex-col items-center justify-center px-4 py-20 text-center">
      <div className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-8 transition-colors duration-200 sm:p-10">
        <p className="text-xs font-semibold text-[var(--accent)] dark:text-[var(--accent)]">
          404 Error
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          Page not found
        </h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          The page you requested does not exist or has been moved.
        </p>
        <Link
          to="/"
          className="mt-6 inline-block rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-white transition-colors duration-200 hover:bg-[var(--accent-hover)]"
        >
          Back to Home
        </Link>
      </div>
    </main>
  )
}
