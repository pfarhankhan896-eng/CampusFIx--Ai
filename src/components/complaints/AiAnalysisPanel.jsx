const PRIORITY_STYLES = {
  High: 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-700/60 dark:bg-rose-950/50 dark:text-rose-200',
  Medium:
    'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-200',
  Low: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-700/60 dark:bg-emerald-950/50 dark:text-emerald-200',
}

export function PriorityBadge({ priority }) {
  if (!priority) return null
  const style =
    PRIORITY_STYLES[priority] ||
    'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]'

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium transition-colors duration-200 ${style}`}
    >
      Unverified priority: {priority}
    </span>
  )
}

export default function AiAnalysisPanel({
  aiAnalysis,
  aiAnalysisStatus,
  aiError,
  compact = false,
}) {
  if (
    ['completed', 'unverified'].includes(aiAnalysisStatus) &&
    aiAnalysis
  ) {
    return (
      <div
        className={`rounded-lg border border-[var(--accent-border)] bg-[var(--accent-tint)] transition-colors duration-200 ${
          compact ? 'p-3' : 'p-4'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[var(--accent)] dark:text-[var(--accent)]">
            Unverified AI Preview
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <PriorityBadge priority={aiAnalysis.priority} />
            <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
              {aiAnalysis.category}
            </span>
          </div>
        </div>

        <p
          className={`mt-2 leading-relaxed text-[var(--text-primary)] ${
            compact ? 'text-xs' : 'text-sm'
          }`}
        >
          {aiAnalysis.summary}
        </p>

        <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">
          Informational only; this client-generated result is not used for
          trusted priority or administrative decisions.
        </p>

        <div className="mt-2.5 grid gap-2 border-t border-[var(--accent-border)] pt-2.5 text-xs sm:grid-cols-2">
          <div>
            <span className="block text-[11px] font-medium text-[var(--text-muted)]">
              Department
            </span>
            <span className="font-medium text-[var(--text-primary)]">
              {aiAnalysis.department}
            </span>
          </div>
          <div>
            <span className="block text-[11px] font-medium text-[var(--text-muted)]">
              Suggested Action
            </span>
            <span className="text-[var(--text-secondary)]">
              {aiAnalysis.suggestedAction}
            </span>
          </div>
        </div>
      </div>
    )
  }

  if (aiAnalysisStatus === 'unavailable' || aiError) {
    return (
      <div
        className={`rounded-lg border border-amber-200 bg-amber-50 transition-colors duration-200 dark:border-amber-700/60 dark:bg-amber-950/40 ${
          compact ? 'px-3 py-2.5' : 'px-4 py-3'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-amber-800 dark:text-amber-200">
            No Trusted AI Analysis
          </span>
          <span className="text-xs text-amber-700 dark:text-amber-300">
            Manual Review
          </span>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-amber-800 dark:text-amber-200/90">
          {aiError ||
            'No server-verified AI analysis is stored for this complaint. Review the submitted details manually.'}
        </p>
      </div>
    )
  }

  return null
}
