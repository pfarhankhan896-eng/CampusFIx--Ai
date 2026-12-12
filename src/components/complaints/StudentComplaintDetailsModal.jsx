import { useEffect } from 'react'
import { formatDate } from '../../utilities/formatDate'
import { getStudentStatusLabel } from '../../utilities/studentDashboard'
import StatusBadge from '../common/StatusBadge'

function getActivityEntries(activityHistory) {
  if (!Array.isArray(activityHistory)) return []

  return activityHistory
    .map((entry) => {
      if (typeof entry === 'string') {
        return { label: entry, date: null }
      }

      if (!entry || typeof entry !== 'object') return null

      const statusLabel =
        typeof entry.status === 'string'
          ? `Status: ${getStudentStatusLabel(entry.status)}`
          : null
      const label = [
        entry.description,
        entry.message,
        entry.remarks,
        entry.action,
        statusLabel,
      ].find((value) => typeof value === 'string' && value.trim())
      const date = entry.timestamp || entry.createdAt || entry.updatedAt || null

      return label || date ? { label: label || '', date } : null
    })
    .filter(Boolean)
}

function DetailField({ label, children }) {
  return (
    <div>
      <dt className="text-xs font-medium text-[var(--text-muted)]">{label}</dt>
      <dd className="mt-1 text-sm leading-relaxed text-[var(--text-primary)]">
        {children}
      </dd>
    </div>
  )
}

export default function StudentComplaintDetailsModal({ complaint, onClose }) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const activityEntries = getActivityEntries(complaint.activityHistory)
  const adminRemarks =
    typeof complaint.adminRemarks === 'string'
      ? complaint.adminRemarks.trim()
      : ''
  const resolutionRemarks =
    typeof complaint.resolutionRemarks === 'string'
      ? complaint.resolutionRemarks.trim()
      : ''

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-complaint-details-title"
    >
      <section
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 shadow-xl sm:p-7"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-mono text-xs font-semibold text-[var(--accent)]">
              {complaint.trackingId}
            </p>
            <h2
              id="student-complaint-details-title"
              className="mt-1 text-xl font-bold tracking-tight text-[var(--text-primary)]"
            >
              {complaint.title}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge
              status={complaint.status}
              label={getStudentStatusLabel(complaint.status)}
            />
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-lg border border-[var(--border-input)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
            >
              Close
            </button>
          </div>
        </div>

        <dl className="mt-5 grid gap-4 border-y border-[var(--border-divider)] py-4 sm:grid-cols-2">
          <DetailField label="Category">{complaint.category || '—'}</DetailField>
          <DetailField label="Location">
            {[complaint.building, complaint.locationDetails]
              .filter(Boolean)
              .join(' — ') || '—'}
          </DetailField>
          <DetailField label="Submitted">
            {formatDate(complaint.createdAt)}
          </DetailField>
          <DetailField label="Last updated">
            {formatDate(complaint.updatedAt)}
          </DetailField>
        </dl>

        <div className="mt-5 space-y-5">
          <section>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Complaint description
            </h3>
            <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-[var(--text-secondary)]">
              {complaint.description || 'No description was recorded.'}
            </p>
          </section>

          <section>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Admin remarks
            </h3>
            <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-[var(--text-secondary)]">
              {adminRemarks || 'Not available in this complaint record.'}
            </p>
          </section>

          <section>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Resolution remarks
            </h3>
            <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-[var(--text-secondary)]">
              {resolutionRemarks || 'Not available in this complaint record.'}
            </p>
          </section>

          <section>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Complaint activity
            </h3>
            {activityEntries.length > 0 ? (
              <ol className="mt-2 space-y-2 border-l border-[var(--border-subtle)] pl-4">
                {activityEntries.map((entry, index) => (
                  <li
                    key={`${entry.label}-${index}`}
                    className="text-sm leading-relaxed text-[var(--text-secondary)]"
                  >
                    {entry.label && <span>{entry.label}</span>}
                    {entry.date && (
                      <span className="mt-0.5 block text-xs text-[var(--text-muted)]">
                        {formatDate(entry.date)}
                      </span>
                    )}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                Activity history is not available in this complaint record.
              </p>
            )}
          </section>
        </div>
      </section>
    </div>
  )
}
