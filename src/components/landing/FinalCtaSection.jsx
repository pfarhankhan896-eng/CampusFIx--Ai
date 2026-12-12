import { Link } from 'react-router-dom'

export default function FinalCtaSection({ onActionClick }) {
  return (
    <section className="border-t border-[var(--border-subtle)] bg-[var(--bg-app)] py-10 transition-colors duration-200 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-6 py-10 text-center transition-colors duration-200 sm:px-10">
          <p className="text-xs font-semibold text-[var(--accent)] dark:text-[var(--accent)]">
            Get Started with CampusFix AI
          </p>
          <h2 className="mx-auto mt-2 max-w-2xl text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Keep campus facilities safe, functional, and accountable
          </h2>
          <p className="mx-auto mt-2.5 max-w-xl text-sm leading-relaxed text-[var(--text-secondary)]">
            Submit a maintenance request in under a minute or look up the status
            of an existing complaint using your tracking ID.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/report"
              className="rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-white transition-colors duration-200 hover:bg-[var(--accent-hover)]"
            >
              Report an Issue
            </Link>
            <button
              type="button"
              onClick={() => onActionClick?.('track')}
              className="cursor-pointer rounded-lg border border-[var(--border-input)] bg-[var(--bg-card)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] transition-colors duration-200 hover:bg-[var(--bg-subtle)]"
            >
              Track Complaint
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
