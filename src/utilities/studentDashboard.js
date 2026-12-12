const PENDING_STATUSES = new Set(['open', 'pending'])

function getTimestampMillis(value) {
  if (!value) return 0
  if (typeof value?.toMillis === 'function') return value.toMillis()
  if (typeof value?.toDate === 'function') return value.toDate().getTime()
  const parsed = new Date(value).getTime()
  return Number.isNaN(parsed) ? 0 : parsed
}

export function getStudentComplaintStatistics(complaints) {
  return complaints.reduce(
    (statistics, complaint) => {
      statistics.total += 1
      const status = complaint.status

      if (PENDING_STATUSES.has(status)) statistics.pending += 1
      else if (status === 'verified') statistics.verified += 1
      else if (status === 'in_progress') statistics.inProgress += 1
      else if (status === 'resolved') statistics.resolved += 1
      else if (status === 'rejected') statistics.rejected += 1

      return statistics
    },
    { total: 0, pending: 0, verified: 0, inProgress: 0, resolved: 0, rejected: 0 }
  )
}

export function getStudentStatusLabel(status) {
  const labels = {
    open: 'Pending',
    pending: 'Pending',
    verified: 'Verified',
    in_progress: 'In Progress',
    resolved: 'Resolved',
    rejected: 'Rejected',
  }

  return labels[status] || String(status || 'Unknown').replaceAll('_', ' ')
}

export function filterAndSortStudentComplaints(
  complaints,
  { searchQuery = '', statusFilter = 'all', categoryFilter = 'all', sortOrder = 'newest' } = {}
) {
  const normalizedQuery = searchQuery.trim().toLowerCase()
  const filtered = complaints.filter((complaint) => {
    if (statusFilter !== 'all') {
      const isPending =
        statusFilter === 'pending' && PENDING_STATUSES.has(complaint.status)
      if (!isPending && complaint.status !== statusFilter) return false
    }

    if (
      categoryFilter !== 'all' &&
      complaint.category !== categoryFilter
    ) {
      return false
    }

    if (!normalizedQuery) return true

    return [
      complaint.trackingId,
      complaint.title,
      complaint.category,
      complaint.building,
      complaint.locationDetails,
      complaint.description,
    ]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(normalizedQuery))
  })

  const direction = sortOrder === 'oldest' ? 1 : -1
  return filtered.sort(
    (a, b) =>
      direction * (getTimestampMillis(a.createdAt) - getTimestampMillis(b.createdAt))
  )
}
