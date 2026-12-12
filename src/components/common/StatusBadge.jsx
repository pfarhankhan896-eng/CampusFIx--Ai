const STATUS_STYLES = {
  open: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-200',
  pending:
    'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-200',
  verified:
    'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-700/60 dark:bg-emerald-950/50 dark:text-emerald-200',
  in_progress:
    'border-[var(--accent-border)] bg-[var(--accent-tint)] text-[var(--accent)] dark:text-[var(--accent)]',
  resolved:
    'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-700/60 dark:bg-emerald-950/50 dark:text-emerald-200',
  rejected:
    'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-700/60 dark:bg-rose-950/50 dark:text-rose-200',
  critical:
    'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-700/60 dark:bg-rose-950/50 dark:text-rose-200',
  neutral:
    'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]',
}

const DEFAULT_LABELS = {
  open: 'Open',
  pending: 'Pending',
  verified: 'Verified',
  in_progress: 'In Progress',
  resolved: 'Resolved',
  rejected: 'Rejected',
  critical: 'Critical',
  neutral: 'Pending',
}

export default function StatusBadge({ status = 'open', label }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.open
  const displayLabel =
    label || DEFAULT_LABELS[status] || status.replace('_', ' ')

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors duration-200 ${style}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {displayLabel}
    </span>
  )
}
