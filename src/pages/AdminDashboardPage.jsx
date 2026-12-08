import { useCallback, useEffect, useMemo, useState } from 'react'
import StatusBadge from '../components/common/StatusBadge'
import AiAnalysisPanel, {
  PriorityBadge,
} from '../components/complaints/AiAnalysisPanel'
import { useAuth } from '../hooks/useAuth'
import {
  getFirestoreErrorMessage,
  listAllFirestoreComplaints,
  updateFirestoreComplaintStatus,
} from '../services/firestoreComplaintService'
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

    setUpdatingId(complaint.firestoreId)
    setUpdateError('')
    setUpdateNotice('')

    try {
      const updated = await updateFirestoreComplaintStatus(
        complaint.firestoreId,
        nextStatus
      )
      setComplaints((prev) =>
        prev.map((item) =>
          item.firestoreId === complaint.firestoreId
            ? { ...item, status: updated.status, updatedAt: updated.updatedAt }
            : item
        )
      )
      setUpdateNotice(
        `Updated ${complaint.trackingId} status to "${nextStatus.replace('_', ' ')}".`
      )
    } catch (error) {
      setUpdateError(
        `Failed to update ${complaint.trackingId}: ${getFirestoreErrorMessage(error)}`
      )
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <div className="relative min-h-[calc(100vh-70px)] bg-[#08090c] bg-tech-grid py-10 sm:py-14">
      <div className="pointer-events-none absolute -top-36 left-1/2 h-80 w-[680px] -translate-x-1/2 rounded-full bg-[#b8ff29]/10 blur-[130px]" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-[#b8ff29]/30 bg-[#b8ff29]/10 px-3 py-1 font-mono text-[11px] font-bold tracking-widest text-[#b8ff29] uppercase">
              <span className="h-2 w-2 rounded-full bg-[#b8ff29]" />
              Admin Operations Console
            </span>
            <h1 className="mt-3 text-3xl font-black tracking-tight text-white uppercase sm:text-5xl">
              Maintenance Queue
            </h1>
            <p className="mt-2 text-sm text-zinc-400">
              Signed in as{' '}
              <span className="font-mono text-zinc-200">{user?.email}</span> •
              Live Cloud Firestore complaints
            </p>
          </div>

          <button
            type="button"
            onClick={fetchComplaints}
            disabled={isLoading}
            className="cursor-pointer rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 font-mono text-xs font-bold tracking-wider text-white uppercase transition hover:border-[#b8ff29]/50 hover:text-[#b8ff29] disabled:opacity-50"
          >
            {isLoading ? 'Refreshing...' : 'Refresh Queue ↻'}
          </button>
        </div>

        {/* Metrics Row */}
        <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-white/10 bg-[#0d0f14] p-5">
            <span className="font-mono text-[10px] tracking-widest text-zinc-500 uppercase">
              Total Complaints
            </span>
            <p className="mt-2 font-mono text-3xl font-black text-white">
              {counts.total}
            </p>
          </div>
          <div className="rounded-2xl border border-amber-400/20 bg-[#0d0f14] p-5">
            <span className="font-mono text-[10px] tracking-widest text-amber-300/80 uppercase">
              Open
            </span>
            <p className="mt-2 font-mono text-3xl font-black text-amber-300">
              {counts.open}
            </p>
          </div>
          <div className="rounded-2xl border border-[#b8ff29]/25 bg-[#0d0f14] p-5">
            <span className="font-mono text-[10px] tracking-widest text-[#b8ff29]/80 uppercase">
              In Progress
            </span>
            <p className="mt-2 font-mono text-3xl font-black text-[#b8ff29]">
              {counts.inProgress}
            </p>
          </div>
          <div className="rounded-2xl border border-emerald-400/20 bg-[#0d0f14] p-5">
            <span className="font-mono text-[10px] tracking-widest text-emerald-300/80 uppercase">
              Resolved
            </span>
            <p className="mt-2 font-mono text-3xl font-black text-emerald-300">
              {counts.resolved}
            </p>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="mt-6 grid gap-3 rounded-2xl border border-white/10 bg-[#0d0f14] p-4 sm:grid-cols-12">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Tracking ID, student, building, or description..."
            className="rounded-xl border border-white/15 bg-[#08090c] px-4 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-[#b8ff29] focus:outline-none sm:col-span-6"
          />

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-white/15 bg-[#08090c] px-3.5 py-2.5 text-sm text-white focus:border-[#b8ff29] focus:outline-none sm:col-span-3"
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
            className="rounded-xl border border-white/15 bg-[#08090c] px-3.5 py-2.5 text-sm text-white focus:border-[#b8ff29] focus:outline-none sm:col-span-3"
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
            className="mt-5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 font-mono text-xs text-rose-200"
          >
            <span className="font-bold text-rose-300">FIRESTORE ERROR:</span>{' '}
            {loadError}
          </div>
        )}

        {updateError && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 font-mono text-xs text-rose-200"
          >
            {updateError}
          </div>
        )}

        {updateNotice && (
          <div
            role="status"
            className="mt-5 rounded-xl border border-[#b8ff29]/35 bg-[#b8ff29]/10 px-4 py-3 font-mono text-xs text-[#b8ff29]"
          >
            {updateNotice}
          </div>
        )}

        {/* Complaints Queue */}
        <div className="mt-6 space-y-4">
          {isLoading ? (
            <div className="rounded-2xl border border-white/10 bg-[#0d0f14] p-10 text-center font-mono text-xs tracking-wider text-zinc-400 uppercase">
              Loading complaints from Firestore...
            </div>
          ) : filteredComplaints.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-[#0d0f14] p-10 text-center text-sm text-zinc-400">
              {complaints.length === 0
                ? 'No complaints found in Firestore yet.'
                : 'No complaints match your current search or filter criteria.'}
            </div>
          ) : (
            filteredComplaints.map((complaint) => {
              const isRowUpdating = updatingId === complaint.firestoreId
              return (
                <article
                  key={complaint.firestoreId}
                  className="rounded-2xl border border-white/10 bg-[#0d0f14] p-5 transition hover:border-white/20 sm:p-6"
                >
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-mono text-sm font-bold text-[#b8ff29]">
                          {complaint.trackingId}
                        </span>
                        <StatusBadge status={complaint.status} />
                        <span className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] font-semibold text-zinc-300 uppercase">
                          {complaint.category}
                        </span>
                        <PriorityBadge priority={complaint.priority} />
                      </div>

                      <h2 className="mt-3 text-lg font-bold tracking-tight text-white">
                        {complaint.title}
                      </h2>
                      <p className="mt-2 text-sm leading-relaxed text-zinc-300">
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

                      <div className="mt-4 grid gap-3 border-t border-white/10 pt-3 font-mono text-[11px] text-zinc-400 sm:grid-cols-3">
                        <div>
                          <span className="block text-[10px] text-zinc-500 uppercase">
                            Student
                          </span>
                          <span className="text-zinc-200">
                            {complaint.studentName}
                          </span>
                          {complaint.contactInfo && (
                            <span className="block truncate text-[10px] text-zinc-500">
                              {complaint.contactInfo}
                            </span>
                          )}
                        </div>
                        <div>
                          <span className="block text-[10px] text-zinc-500 uppercase">
                            Building & Location
                          </span>
                          <span className="text-zinc-200">
                            {complaint.building}
                          </span>
                          <span className="block text-[10px] text-zinc-500">
                            {complaint.locationDetails}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[10px] text-zinc-500 uppercase">
                            Submitted
                          </span>
                          <span className="text-zinc-200">
                            {formatDate(complaint.createdAt)}
                          </span>
                          {complaint.photoName && (
                            <span className="block truncate text-[10px] text-zinc-500">
                              Photo: {complaint.photoName}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Status Update Controls */}
                    <div className="shrink-0 rounded-xl border border-white/10 bg-[#08090c] p-3 lg:w-64">
                      <span className="block font-mono text-[10px] font-bold tracking-widest text-zinc-500 uppercase">
                        Update Status
                      </span>
                      <div className="mt-2.5 grid grid-cols-3 gap-1.5 lg:grid-cols-1">
                        {STATUS_ACTIONS.map((action) => {
                          const isCurrent = complaint.status === action.value
                          return (
                            <button
                              key={action.value}
                              type="button"
                              disabled={isCurrent || isRowUpdating}
                              onClick={() =>
                                handleStatusUpdate(complaint, action.value)
                              }
                              className={`cursor-pointer rounded-lg border px-3 py-2 font-mono text-[11px] font-bold uppercase transition ${
                                isCurrent
                                  ? 'border-[#b8ff29]/60 bg-[#b8ff29]/15 text-[#b8ff29]'
                                  : 'border-white/10 bg-white/[0.03] text-zinc-300 hover:border-white/30 hover:text-white disabled:cursor-not-allowed disabled:opacity-50'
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
                    </div>
                  </div>
                </article>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
