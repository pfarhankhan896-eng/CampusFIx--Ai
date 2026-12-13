import { useCallback, useEffect, useMemo, useState } from 'react'
import StatusBadge from '../components/common/StatusBadge'
import AiAnalysisPanel, {
  PriorityBadge,
} from '../components/complaints/AiAnalysisPanel'
import { useAuth } from '../hooks/useAuth'
import {
  getFirestoreErrorMessage,
  listAllFirestoreComplaints,
} from '../services/firestoreComplaintService'
import { updateComplaintStatus } from '../services/adminComplaintService'
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_STATUSES,
} from '../utilities/constants'
import { formatDate } from '../utilities/formatDate'

const STATUS_ACTIONS = [
  { value: COMPLAINT_STATUSES.OPEN, label: 'Open' },
  { value: COMPLAINT_STATUSES.IN_PROGRESS, label: 'In Progress' },
  { value: COMPLAINT_STATUSES.RESOLVED, label: 'Resolved' },
]

export default function AdminDashboardPage() {
  const { user } = useAuth()
  const [complaints, setComplaints] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [updatingId, setUpdatingId] = useState(null)
  const [updateError, setUpdateError] = useState('')
  const [updateNotice, setUpdateNotice] = useState('')

  const loadInitialComplaints = useCallback(() => {
    let active = true
    listAllFirestoreComplaints()
      .then((items) => {
        if (!active) return
        setComplaints(items)
        setLoadError('')
      })
      .catch((error) => {
        if (!active) return
        setLoadError(getFirestoreErrorMessage(error))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    return loadInitialComplaints()
  }, [loadInitialComplaints])

  const fetchComplaints = async () => {
    setIsLoading(true)
    setLoadError('')
    try {
      const items = await listAllFirestoreComplaints()
      setComplaints(items)
    } catch (error) {
      setLoadError(getFirestoreErrorMessage(error))
    } finally {
      setIsLoading(false)
    }
  }

  const counts = useMemo(() => {
    return complaints.reduce(
      (acc, item) => {
        acc.total += 1
        if (item.status === COMPLAINT_STATUSES.OPEN) acc.open += 1
        else if (item.status === COMPLAINT_STATUSES.IN_PROGRESS)
          acc.inProgress += 1
        else if (item.status === COMPLAINT_STATUSES.RESOLVED) acc.resolved += 1
        return acc
      },
      { total: 0, open: 0, inProgress: 0, resolved: 0 }
    )
  }, [complaints])

  const filteredComplaints = useMemo(() => {
    const queryText = searchQuery.trim().toLowerCase()
    return complaints.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) {
        return false
      }
      if (categoryFilter !== 'all' && item.category !== categoryFilter) {
        return false
      }
      if (!queryText) return true

      const haystack = [
        item.trackingId,
        item.studentName,
        item.studentEmail,
        item.title,
        item.building,
        item.locationDetails,
        item.description,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()

      return haystack.includes(queryText)
    })
  }, [complaints, statusFilter, categoryFilter, searchQuery])

  const handleStatusUpdate = async (complaint, nextStatus) => {
    if (complaint.status === nextStatus || updatingId) return

    let resolutionRemarks
    if (nextStatus === COMPLAINT_STATUSES.RESOLVED) {
      resolutionRemarks = window.prompt(
        'Optional resolution remarks (maximum 2000 characters):'
      )
      if (resolutionRemarks === null) return
    }

    setUpdatingId(complaint.firestoreId)
    setUpdateError('')
    setUpdateNotice('')

    try {
      const updated = await updateComplaintStatus({
        user,
        complaintId: complaint.firestoreId,
        status: nextStatus,
        resolutionRemarks,
      })
      setComplaints((prev) =>
        prev.map((item) =>
          item.firestoreId === complaint.firestoreId
            ? {
                ...item,
                status: updated.status,
                updatedAt: updated.updatedAt || item.updatedAt,
                resolutionRemarks:
                  updated.resolutionRemarks ?? item.resolutionRemarks,
              }
            : item
        )
      )
      setUpdateNotice(
        updated.changed === false
          ? `${complaint.trackingId} already has the requested status.`
          : `Updated ${complaint.trackingId} status to "${nextStatus.replace('_', ' ')}".`
      )
    } catch (error) {
      setUpdateError(
        `Failed to update ${complaint.trackingId}: ${getFirestoreErrorMessage(error)}`
      )
    } finally {
      setUpdatingId(null)
    }
  }

  const renderStatusControls = (complaint, compact = false) => {
    const isRowUpdating = updatingId === complaint.firestoreId
    return (
      <div
        className={
          compact
            ? 'grid grid-cols-3 gap-1.5'
            : 'flex flex-col gap-1.5 min-w-[132px]'
        }
      >
        {STATUS_ACTIONS.map((action) => {
          const isCurrent = complaint.status === action.value
          return (
            <button
              key={action.value}
              type="button"
              disabled={isCurrent || isRowUpdating}
              onClick={() => handleStatusUpdate(complaint, action.value)}
              className={`cursor-pointer rounded-md border px-2.5 py-1.5 text-xs font-medium transition ${
                isCurrent
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                  : 'border-[var(--border-input)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] disabled:cursor-not-allowed disabled:opacity-50'
              }`}
            >
              {isRowUpdating && !isCurrent
                ? '...'
                : isCurrent
                  ? `✓ ${action.label}`
                  : action.label}
            </button>
          )
        })}
      </div>
    )
  }

  return (
    <div className="min-h-[calc(100vh-64px)] bg-[var(--bg-app)] py-8 transition-colors duration-200 sm:py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center rounded-full border border-[var(--accent-border)] bg-[var(--accent-tint)] px-3 py-1 text-xs font-medium text-[var(--accent)] dark:text-[var(--accent)]">
              Admin Console
            </span>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              Maintenance Queue
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Signed in as{' '}
              <span className="font-medium text-[var(--text-primary)]">
                {user?.email}
              </span>{' '}
              • Live Cloud Firestore complaints
            </p>
          </div>

          <button
            type="button"
            onClick={fetchComplaints}
            disabled={isLoading}
            className="cursor-pointer rounded-lg border border-[var(--border-input)] bg-[var(--bg-card)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-subtle)] disabled:opacity-50"
          >
            {isLoading ? 'Refreshing...' : 'Refresh Queue'}
          </button>
        </div>

        {/* Summary Cards */}
        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 transition-colors duration-200 sm:p-5">
            <span className="text-xs font-medium text-[var(--text-muted)]">
              Total Complaints
            </span>
            <p className="mt-1 text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
              {counts.total}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 transition-colors duration-200 sm:p-5">
            <span className="text-xs font-medium text-amber-700 dark:text-amber-300">
              Open
            </span>
            <p className="mt-1 text-2xl font-bold text-amber-700 dark:text-amber-300 sm:text-3xl">
              {counts.open}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 transition-colors duration-200 sm:p-5">
            <span className="text-xs font-medium text-[var(--accent)] dark:text-[var(--accent)]">
              In Progress
            </span>
            <p className="mt-1 text-2xl font-bold text-[var(--accent)] dark:text-[var(--accent)] sm:text-3xl">
              {counts.inProgress}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 transition-colors duration-200 sm:p-5">
            <span className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
              Resolved
            </span>
            <p className="mt-1 text-2xl font-bold text-emerald-700 dark:text-emerald-300 sm:text-3xl">
              {counts.resolved}
            </p>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="mt-5 grid gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 transition-colors duration-200 sm:grid-cols-12">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Tracking ID, student, building, or description..."
            className="rounded-lg border border-[var(--border-input)] bg-[var(--bg-card)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20 focus:outline-none sm:col-span-6"
          />

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-[var(--border-input)] bg-[var(--bg-card)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20 focus:outline-none sm:col-span-3"
          >
            <option value="all">All Statuses</option>
            <option value={COMPLAINT_STATUSES.OPEN}>Open</option>
            <option value={COMPLAINT_STATUSES.IN_PROGRESS}>In Progress</option>
            <option value={COMPLAINT_STATUSES.RESOLVED}>Resolved</option>
          </select>

          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border border-[var(--border-input)] bg-[var(--bg-card)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20 focus:outline-none sm:col-span-3"
          >
            <option value="all">All Categories</option>
            {COMPLAINT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        {/* Feedback Banners */}
        {loadError && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 dark:border-rose-700/60 dark:bg-rose-950/50 dark:text-rose-200"
          >
            <span className="font-semibold">Firestore Error:</span> {loadError}
          </div>
        )}

        {updateError && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 dark:border-rose-700/60 dark:bg-rose-950/50 dark:text-rose-200"
          >
            {updateError}
          </div>
        )}

        {updateNotice && (
          <div
            role="status"
            className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800 dark:border-emerald-700/60 dark:bg-emerald-950/50 dark:text-emerald-200"
          >
            {updateNotice}
          </div>
        )}

        {/* Complaints Queue: Table on Desktop, Cards on Mobile */}
        <div className="mt-5">
          {isLoading ? (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-10 text-center text-sm text-[var(--text-muted)]">
              Loading complaints from Firestore...
            </div>
          ) : filteredComplaints.length === 0 ? (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-10 text-center text-sm text-[var(--text-muted)]">
              {complaints.length === 0
                ? 'No complaints found in Firestore yet.'
                : 'No complaints match your current search or filter criteria.'}
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] transition-colors duration-200 lg:block">
                <table className="w-full border-collapse text-left">
                  <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-xs font-semibold text-[var(--text-secondary)]">
                    <tr>
                      <th className="px-4 py-3">Ticket & Date</th>
                      <th className="px-4 py-3">Issue, Location & AI Triage</th>
                      <th className="px-4 py-3">Student</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Update Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-divider)] text-sm">
                    {filteredComplaints.map((complaint) => (
                      <tr
                        key={complaint.firestoreId}
                        className="align-top transition hover:bg-[var(--bg-subtle)]/70"
                      >
                        <td className="px-4 py-4 whitespace-nowrap">
                          <span className="block font-mono text-xs font-bold text-[var(--accent)] dark:text-[var(--accent)]">
                            {complaint.trackingId}
                          </span>
                          <span className="mt-1 block text-xs text-[var(--text-muted)]">
                            {formatDate(complaint.createdAt)}
                          </span>
                        </td>

                        <td className="max-w-md px-4 py-4">
                          <p className="font-semibold text-[var(--text-primary)]">
                            {complaint.title}
                          </p>
                          <p className="mt-0.5 text-xs font-medium text-[var(--text-muted)]">
                            {complaint.building} — {complaint.locationDetails}
                          </p>
                          <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                            {complaint.description}
                          </p>
                          {complaint.photoName && (
                            <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                              Photo: {complaint.photoName}
                            </p>
                          )}
                          {(complaint.aiAnalysis ||
                            complaint.aiAnalysisStatus === 'unavailable') && (
                            <div className="mt-3">
                              <AiAnalysisPanel
                                aiAnalysis={complaint.aiAnalysis}
                                aiAnalysisStatus={complaint.aiAnalysisStatus}
                                compact
                              />
                            </div>
                          )}
                        </td>

                        <td className="px-4 py-4 text-xs">
                          <p className="font-medium text-[var(--text-primary)]">
                            {complaint.studentName}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                            {complaint.studentNameSource === 'firebase_profile'
                              ? 'Firebase profile name'
                              : 'Self-reported'}
                          </p>
                          {complaint.contactInfo && (
                            <p className="mt-0.5 text-[var(--text-muted)]">
                              {complaint.contactInfo}
                            </p>
                          )}
                        </td>

                        <td className="px-4 py-4">
                          <span className="inline-block rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
                            {complaint.category}
                          </span>
                          {complaint.priority && (
                            <div className="mt-1.5">
                              <PriorityBadge priority={complaint.priority} />
                            </div>
                          )}
                        </td>

                        <td className="px-4 py-4 whitespace-nowrap">
                          <StatusBadge status={complaint.status} />
                        </td>

                        <td className="px-4 py-4">
                          {renderStatusControls(complaint)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile & Tablet Cards */}
              <div className="space-y-4 lg:hidden">
                {filteredComplaints.map((complaint) => (
                  <article
                    key={complaint.firestoreId}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 transition-colors duration-200"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[var(--accent)] dark:text-[var(--accent)]">
                          {complaint.trackingId}
                        </span>
                        <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
                          {complaint.category}
                        </span>
                        <PriorityBadge priority={complaint.priority} />
                      </div>
                      <StatusBadge status={complaint.status} />
                    </div>

                    <h2 className="mt-2.5 text-base font-semibold text-[var(--text-primary)]">
                      {complaint.title}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {complaint.description}
                    </p>

                    {(complaint.aiAnalysis ||
                      complaint.aiAnalysisStatus === 'unavailable') && (
                      <div className="mt-3">
                        <AiAnalysisPanel
                          aiAnalysis={complaint.aiAnalysis}
                          aiAnalysisStatus={complaint.aiAnalysisStatus}
                          compact
                        />
                      </div>
                    )}

                    <div className="mt-3 grid gap-2 border-t border-[var(--border-divider)] pt-3 text-xs text-[var(--text-secondary)] sm:grid-cols-3">
                      <div>
                        <span className="block text-[11px] text-[var(--text-muted)]">
                          Student
                        </span>
                        <span className="font-medium text-[var(--text-primary)]">
                          {complaint.studentName}
                        </span>
                        <span className="block text-[11px] text-[var(--text-muted)]">
                          {complaint.studentNameSource === 'firebase_profile'
                            ? 'Firebase profile name'
                            : 'Self-reported'}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[11px] text-[var(--text-muted)]">
                          Location
                        </span>
                        <span className="font-medium text-[var(--text-primary)]">
                          {complaint.building} — {complaint.locationDetails}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[11px] text-[var(--text-muted)]">
                          Submitted
                        </span>
                        <span className="font-medium text-[var(--text-primary)]">
                          {formatDate(complaint.createdAt)}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 border-t border-[var(--border-divider)] pt-3">
                      <span className="mb-2 block text-xs font-semibold text-[var(--text-secondary)]">
                        Update Status
                      </span>
                      {renderStatusControls(complaint, true)}
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
