import { useEffect, useState } from 'react'
import {
  getFirestoreErrorMessage,
  subscribeComplaintStatusHistory,
} from '../../services/firestoreComplaintService'
import { formatDate, formatDateTime } from '../../utilities/formatDate'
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
  const [historyState, setHistoryState] = useState({
    complaintId: null,
    events: [],
    loading: false,
    error: '',
  })

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  useEffect(() => {
    let active = true
    let unsubscribe

    if (!complaint.firestoreId) return undefined

    Promise.resolve().then(() => {
      if (!active) return

      setHistoryState((current) =>
        current.complaintId === complaint.firestoreId
          ? { ...current, loading: true, error: '' }
          : {
              complaintId: complaint.firestoreId,
              events: [],
              loading: true,
              error: '',
            }
      )

      try {
        unsubscribe = subscribeComplaintStatusHistory(
          complaint.firestoreId,
          (events) => {
            if (!active) return
            setHistoryState({
              complaintId: complaint.firestoreId,
              events,
              loading: false,
              error: '',
            })
          },
          (error) => {
            if (!active) return
            setHistoryState({
              complaintId: complaint.firestoreId,
              events: [],
              loading: false,
              error: getFirestoreErrorMessage(error),
            })
          }
        )
      } catch (error) {
        setHistoryState({
          complaintId: complaint.firestoreId,
          events: [],
          loading: false,
          error: getFirestoreErrorMessage(error),
        })
      }
    })

    return () => {
      active = false
      unsubscribe?.()
    }
  }, [complaint.firestoreId])

  const hasCurrentHistory =
    Boolean(complaint.firestoreId) &&
    historyState.complaintId === complaint.firestoreId
  const statusHistory = hasCurrentHistory ? historyState.events : []
  const historyLoading =
    Boolean(complaint.firestoreId) &&
    (!hasCurrentHistory || historyState.loading)
  const historyError = hasCurrentHistory ? historyState.error : ''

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
              Status history
            </h3>
            {historyLoading ? (
              <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                Loading status history…
              </p>
            ) : historyError ? (
              <p
                role="alert"
                className="mt-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700"
              >
                {historyError}
              </p>
            ) : statusHistory.length > 0 ? (
              <ol className="mt-2 space-y-3 border-l border-[var(--border-subtle)] pl-4">
                {statusHistory.map((event) => (
                  <li
                    key={event.id}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3"
                  >
                    <p className="text-sm font-medium text-[var(--text-primary)]">
                      {getStudentStatusLabel(event.fromStatus)}{' '}
                      <span aria-hidden="true">→</span>{' '}
                      {getStudentStatusLabel(event.toStatus)}
                    </p>
                    <time className="mt-0.5 block text-xs text-[var(--text-muted)]">
                      {formatDateTime(event.changedAt)}
                    </time>
                    {event.resolutionRemarks && (
                      <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[var(--text-secondary)]">
                        {event.resolutionRemarks}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            ) : complaint.firestoreId ? (
              <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                No status changes have been recorded for this complaint.
              </p>
            ) : (
              <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                Status history is available only for Firestore complaints.
              </p>
            )}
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
