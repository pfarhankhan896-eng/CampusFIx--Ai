import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import StudentComplaintDetailsModal from '../components/complaints/StudentComplaintDetailsModal'
import StatusBadge from '../components/common/StatusBadge'
import { useAuth } from '../hooks/useAuth'
import {
  getFirestoreErrorMessage,
  subscribeStudentFirestoreComplaints,
} from '../services/firestoreComplaintService'
import { COMPLAINT_CATEGORIES } from '../utilities/constants'
import { formatDate } from '../utilities/formatDate'
import {
  filterAndSortStudentComplaints,
  getStudentComplaintStatistics,
  getStudentStatusLabel,
} from '../utilities/studentDashboard'

const STATUS_FILTERS = [
  { value: 'pending', label: 'Pending' },
  { value: 'verified', label: 'Verified' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'rejected', label: 'Rejected' },
]

const EMPTY_COMPLAINTS = []

export default function StudentDashboardPage() {
  const { user } = useAuth()
  const [complaintSnapshot, setComplaintSnapshot] = useState({
    uid: null,
    items: [],
  })
  const [subscriptionState, setSubscriptionState] = useState({
    uid: null,
    retryCount: -1,
    isLoaded: false,
    error: '',
  })
  const [retryCount, setRetryCount] = useState(0)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [sortOrder, setSortOrder] = useState('newest')
  const [selectedComplaint, setSelectedComplaint] = useState(null)

  useEffect(() => {
    let active = true
    let unsubscribe

    if (!user?.uid) {
      return undefined
    }

    Promise.resolve()
      .then(() => {
        if (!active) return
        unsubscribe = subscribeStudentFirestoreComplaints(
          user.uid,
          (items) => {
            if (!active) return
            setComplaintSnapshot({ uid: user.uid, items })
            setSubscriptionState({
              uid: user.uid,
              retryCount,
              isLoaded: true,
              error: '',
            })
          },
          (error) => {
            if (!active) return
            setSubscriptionState({
              uid: user.uid,
              retryCount,
              isLoaded: true,
              error: getFirestoreErrorMessage(error),
            })
          }
        )
      })
      .catch((error) => {
        if (!active) return
        setSubscriptionState({
          uid: user.uid,
          retryCount,
          isLoaded: true,
          error: getFirestoreErrorMessage(error),
        })
      })

    return () => {
      active = false
      unsubscribe?.()
    }
  }, [user?.uid, retryCount])

  const complaints =
    complaintSnapshot.uid === user?.uid
      ? complaintSnapshot.items
      : EMPTY_COMPLAINTS
  const isCurrentSubscription =
    subscriptionState.uid === user?.uid &&
    subscriptionState.retryCount === retryCount
  const isLoading =
    !isCurrentSubscription || !subscriptionState.isLoaded
  const loadError = isCurrentSubscription ? subscriptionState.error : ''

  const statistics = useMemo(
    () => getStudentComplaintStatistics(complaints),
    [complaints]
  )

  const visibleComplaints = useMemo(
    () =>
      filterAndSortStudentComplaints(complaints, {
        searchQuery,
        statusFilter,
        categoryFilter,
        sortOrder,
      }),
    [complaints, searchQuery, statusFilter, categoryFilter, sortOrder]
  )

  const displayName =
    user?.displayName?.trim() || user?.email || 'CampusFix student'
  const displayedSelectedComplaint = selectedComplaint
    ? complaints.find(
        (item) => item.firestoreId === selectedComplaint.firestoreId
      ) || selectedComplaint
    : null

  const statisticCards = [
    {
      label: 'Total complaints',
      value: statistics.total,
      detail: 'All your Firestore complaints',
      color: 'text-[var(--text-primary)]',
    },
    {
      label: 'Pending',
      value: statistics.pending,
      detail: 'Open and awaiting action',
      color: 'text-amber-700',
    },
    {
      label: 'Verified',
      value: statistics.verified,
      detail:
        statistics.verified > 0
          ? 'Verified complaints'
          : 'Not in the current workflow',
      color: 'text-[var(--accent)]',
    },
    {
      label: 'In progress',
      value: statistics.inProgress,
      detail: 'Currently being addressed',
      color: 'text-[var(--accent)]',
    },
    {
      label: 'Resolved',
      value: statistics.resolved,
      detail: 'Marked as resolved',
      color: 'text-emerald-700',
    },
    {
      label: 'Rejected',
      value: statistics.rejected,
      detail:
        statistics.rejected > 0
          ? 'Rejected complaints'
          : 'Not in the current workflow',
      color: 'text-rose-700',
    },
  ]

  return (
    <main className="min-h-[calc(100vh-64px)] bg-[var(--bg-app)] py-8 transition-colors duration-200 sm:py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center rounded-full border border-[var(--accent-border)] bg-[var(--accent-tint)] px-3 py-1 text-xs font-medium text-[var(--accent)]">
              Student Dashboard
            </span>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              Welcome, {displayName}
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Follow your campus requests and their latest status.
            </p>
          </div>
          <Link
            to="/report"
            className="rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-white transition-colors duration-200 hover:bg-[var(--accent-hover)]"
          >
            Report an Issue
          </Link>
        </header>

        <section
          aria-label="Complaint statistics"
          className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-6"
        >
          {statisticCards.map((card) => (
            <article
              key={card.label}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4"
            >
              <p className="text-xs font-medium text-[var(--text-muted)]">
                {card.label}
              </p>
              <p className={`mt-2 text-2xl font-bold ${card.color}`}>
                {isLoading ? '—' : card.value}
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-muted)]">
                {card.detail}
              </p>
            </article>
          ))}
        </section>

        {loadError && (
          <div
            role="alert"
            className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-700/60 dark:bg-rose-950/50 dark:text-rose-200"
          >
            <span>{loadError}</span>
            <button
              type="button"
              onClick={() => setRetryCount((count) => count + 1)}
              className="cursor-pointer rounded-lg border border-rose-200 bg-[var(--bg-card)] px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 dark:border-rose-700/60 dark:text-rose-200 dark:hover:bg-rose-950/60"
            >
              Retry
            </button>
          </div>
        )}

        <section
          id="my-complaints"
          aria-labelledby="my-complaints-heading"
          className="mt-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 sm:p-6"
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2
                id="my-complaints-heading"
                className="text-lg font-semibold text-[var(--text-primary)]"
              >
                My Complaints
              </h2>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                {isLoading
                  ? 'Connecting to your Firestore records…'
                  : `${complaints.length} complaint${complaints.length === 1 ? '' : 's'} from your account`}
              </p>
            </div>
            <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)]">
              Live Firestore updates
            </span>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search ID, title, or location"
              aria-label="Search complaints"
              className="rounded-lg border border-[var(--border-input)] bg-[var(--bg-card)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20 focus:outline-none"
            />
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="rounded-lg border border-[var(--border-input)] bg-[var(--bg-card)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20 focus:outline-none"
            >
              <option value="all">All statuses</option>
              {STATUS_FILTERS.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              className="rounded-lg border border-[var(--border-input)] bg-[var(--bg-card)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20 focus:outline-none"
            >
              <option value="all">All categories</option>
              {COMPLAINT_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
            <select
              aria-label="Sort complaints by submission date"
              value={sortOrder}
              onChange={(event) => setSortOrder(event.target.value)}
              className="rounded-lg border border-[var(--border-input)] bg-[var(--bg-card)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20 focus:outline-none"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </div>

          {isLoading ? (
            <div className="mt-5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-8 text-center text-sm text-[var(--text-muted)]">
              Loading your complaints…
            </div>
          ) : complaints.length === 0 && !loadError ? (
            <div className="mt-5 rounded-lg border border-dashed border-[var(--border-input)] bg-[var(--bg-subtle)] px-5 py-10 text-center">
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                No complaints yet
              </h3>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                Your submitted campus issues will appear here.
              </p>
              <Link
                to="/report"
                className="mt-4 inline-flex rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-hover)]"
              >
                Report an Issue
              </Link>
            </div>
          ) : visibleComplaints.length === 0 && !loadError ? (
            <div className="mt-5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-8 text-center text-sm text-[var(--text-secondary)]">
              No complaints match those filters.
            </div>
          ) : (
            <div className="mt-5 grid gap-3">
              {visibleComplaints.map((complaint) => (
                <article
                  key={complaint.firestoreId || complaint.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 sm:p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-semibold text-[var(--accent)]">
                        {complaint.trackingId}
                      </p>
                      <h3 className="mt-1 text-base font-semibold text-[var(--text-primary)]">
                        {complaint.title}
                      </h3>
                    </div>
                    <StatusBadge
                      status={complaint.status}
                      label={getStudentStatusLabel(complaint.status)}
                    />
                  </div>

                  <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <dt className="text-xs text-[var(--text-muted)]">
                        Category
                      </dt>
                      <dd className="mt-0.5 font-medium text-[var(--text-secondary)]">
                        {complaint.category || '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[var(--text-muted)]">
                        Location
                      </dt>
                      <dd className="mt-0.5 font-medium text-[var(--text-secondary)]">
                        {[complaint.building, complaint.locationDetails]
                          .filter(Boolean)
                          .join(' — ') || '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[var(--text-muted)]">
                        Submitted
                      </dt>
                      <dd className="mt-0.5 font-medium text-[var(--text-secondary)]">
                        {formatDate(complaint.createdAt)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[var(--text-muted)]">
                        Last updated
                      </dt>
                      <dd className="mt-0.5 font-medium text-[var(--text-secondary)]">
                        {formatDate(complaint.updatedAt)}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-4 flex justify-end border-t border-[var(--border-divider)] pt-3">
                    <button
                      type="button"
                      onClick={() => setSelectedComplaint(complaint)}
                      className="cursor-pointer rounded-lg border border-[var(--accent-border)] bg-[var(--accent-tint)] px-3.5 py-2 text-xs font-semibold text-[var(--accent)] hover:opacity-90"
                    >
                      View Details
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      {displayedSelectedComplaint && (
        <StudentComplaintDetailsModal
          complaint={displayedSelectedComplaint}
          onClose={() => setSelectedComplaint(null)}
        />
      )}
    </main>
  )
}
