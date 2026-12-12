import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import {
  findComplaintByTrackingId,
  loadComplaintsWithStatus,
} from '../../services/complaintService'
import { formatDate } from '../../utilities/formatDate'
import StatusBadge from '../common/StatusBadge'
import AiAnalysisPanel, { PriorityBadge } from './AiAnalysisPanel'

export default function TrackComplaintModal({ isOpen, onClose }) {
  const { user } = useAuth()
  const [trackingQuery, setTrackingQuery] = useState('')
  const [recentComplaints, setRecentComplaints] = useState([])
  const [selectedComplaint, setSelectedComplaint] = useState(null)
  const [notFoundMessage, setNotFoundMessage] = useState('')
  const [cloudError, setCloudError] = useState('')

  useEffect(() => {
    if (!isOpen) return undefined

    let active = true
    loadComplaintsWithStatus({ uid: user?.uid }).then(
      ({ complaints, cloudError: loadError }) => {
        if (!active) return
        setRecentComplaints(complaints)
        setCloudError(loadError || '')
        setSelectedComplaint((prev) => {
          if (!prev) return null
          return (
            complaints.find(
              (item) =>
                item.trackingId?.toUpperCase() ===
                prev.trackingId?.toUpperCase()
            ) || prev
          )
        })
      }
    )

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)

    return () => {
      active = false
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [isOpen, onClose, user?.uid])

  if (!isOpen) return null

  const handleLookup = async (event) => {
    event.preventDefault()
    setNotFoundMessage('')

    const cleaned = trackingQuery.trim().toUpperCase()
    if (!cleaned) {
      setSelectedComplaint(null)
      setNotFoundMessage('Enter a tracking ID such as CF-26-XXXXXX.')
      return
    }

    const { complaint, cloudError: lookupError } =
      await findComplaintByTrackingId(cleaned, { uid: user?.uid })
    if (lookupError) {
      setCloudError(lookupError)
    }

    if (!complaint) {
      setSelectedComplaint(null)
      setNotFoundMessage(`No complaint found for "${cleaned}".`)
      return
    }

    setSelectedComplaint(complaint)
  }

  const handleSelectRecent = (complaint) => {
    setTrackingQuery(complaint.trackingId)
    setSelectedComplaint(complaint)
    setNotFoundMessage('')
  }

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="track-modal-title"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-[var(--border-input)] bg-[var(--bg-card)] p-6 transition-colors duration-200"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[var(--accent)] dark:text-[var(--accent)]">
            {user
              ? 'Cloud Firestore & Local Lookup'
              : 'Local Browser Lookup (Sign in for Cloud)'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-[var(--border-input)] bg-[var(--bg-card)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)] transition-colors duration-200 hover:bg-[var(--bg-subtle)]"
          >
            Close
          </button>
        </div>

        <h3
          id="track-modal-title"
          className="mt-3 text-xl font-bold tracking-tight text-[var(--text-primary)]"
        >
          Track Your Complaint
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
          {user
            ? 'Search your Cloud Firestore tickets and locally saved browser submissions by Tracking ID.'
            : 'Searching complaints saved on this browser. Sign in to view your Cloud Firestore tickets.'}
        </p>

        <form onSubmit={handleLookup} className="mt-4 flex gap-2.5">
          <input
            type="text"
            value={trackingQuery}
            onChange={(e) => setTrackingQuery(e.target.value)}
            placeholder="Enter Tracking ID (e.g. CF-26-...)"
            className="flex-1 rounded-lg border border-[var(--border-input)] bg-[var(--bg-card)] px-3.5 py-2 font-mono text-xs text-[var(--text-primary)] uppercase placeholder:font-sans placeholder:normal-case placeholder-[var(--text-muted)] transition-colors duration-200 focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20 focus:outline-none"
          />
          <button
            type="submit"
            className="cursor-pointer rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white transition-colors duration-200 hover:bg-[var(--accent-hover)]"
          >
            Find
          </button>
        </form>

        {cloudError && (
          <p className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-700/60 dark:bg-rose-950/50 dark:text-rose-200">
            {cloudError}
          </p>
        )}

        {notFoundMessage && (
          <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200">
            {notFoundMessage}
          </p>
        )}

        {selectedComplaint && (
          <div className="mt-4 rounded-lg border border-[var(--accent-border)] bg-[var(--bg-subtle)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-sm font-bold text-[var(--accent)] dark:text-[var(--accent)]">
                  {selectedComplaint.trackingId}
                </span>
                <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-card)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]">
                  {selectedComplaint.storageMode === 'firestore'
                    ? 'Cloud'
                    : 'Local'}
                </span>
                <PriorityBadge priority={selectedComplaint.priority} />
              </div>
              <StatusBadge status={selectedComplaint.status} />
            </div>
            <p className="mt-2 text-sm font-semibold text-[var(--text-primary)]">
              {selectedComplaint.title}
            </p>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              {selectedComplaint.building} — {selectedComplaint.locationDetails}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
              {selectedComplaint.description}
            </p>
            {(selectedComplaint.aiAnalysis ||
              selectedComplaint.aiAnalysisStatus === 'unavailable') && (
              <div className="mt-3">
                <AiAnalysisPanel
                  aiAnalysis={selectedComplaint.aiAnalysis}
                  aiAnalysisStatus={selectedComplaint.aiAnalysisStatus}
                  aiError={selectedComplaint.aiError}
                  compact
                />
              </div>
            )}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-divider)] pt-2.5 text-[11px] text-[var(--text-muted)]">
              <span>
                {selectedComplaint.category} • {selectedComplaint.studentName}
              </span>
              <span>{formatDate(selectedComplaint.createdAt)}</span>
            </div>
            {selectedComplaint.photoDataUrl && (
              <img
                src={selectedComplaint.photoDataUrl}
                alt="Complaint evidence"
                className="mt-3 max-h-40 rounded-lg border border-[var(--border-subtle)] object-cover"
              />
            )}
          </div>
        )}

        {/* Recent Complaints */}
        <div className="mt-5 border-t border-[var(--border-divider)] pt-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--text-secondary)]">
              Your Complaints ({recentComplaints.length})
            </span>
            <Link
              to="/report"
              onClick={onClose}
              className="text-xs font-semibold text-[var(--accent)] hover:underline dark:text-[var(--accent)]"
            >
              + New Report
            </Link>
          </div>

          {recentComplaints.length === 0 ? (
            <p className="mt-2 text-xs text-[var(--text-muted)]">
              No submitted complaints found yet.
            </p>
          ) : (
            <div className="mt-2.5 max-h-44 space-y-2 overflow-y-auto pr-1">
              {recentComplaints.map((item) => (
                <button
                  key={item.trackingId}
                  type="button"
                  onClick={() => handleSelectRecent(item)}
                  className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-left transition-colors duration-200 hover:border-[var(--accent)] hover:bg-[var(--accent-tint)]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-[var(--text-primary)]">
                      <span className="mr-1.5 font-mono font-semibold text-[var(--accent)] dark:text-[var(--accent)]">
                        {item.trackingId}
                      </span>
                      {item.title}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">
                      {item.storageMode === 'firestore' ? 'Cloud' : 'Local'} •{' '}
                      {item.building} • {formatDate(item.createdAt)}
                    </p>
                  </div>
                  <StatusBadge status={item.status} />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
