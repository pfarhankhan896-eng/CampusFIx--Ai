import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  filterAndSortStudentComplaints,
  getStudentComplaintStatistics,
  getStudentStatusLabel,
} from './studentDashboard.js'

const complaints = [
  {
    trackingId: 'CF-26-OLD',
    title: 'Library lighting',
    category: 'Electrical',
    building: 'Central Library',
    locationDetails: 'Room 12',
    description: 'Lights are out',
    status: 'open',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    trackingId: 'CF-26-NEW',
    title: 'Water leak',
    category: 'Plumbing',
    building: 'North Hostel',
    locationDetails: 'Room 8',
    description: 'Leak under the sink',
    status: 'in_progress',
    createdAt: { toMillis: () => Date.parse('2026-02-01T00:00:00.000Z') },
  },
  { status: 'pending' },
  { status: 'verified' },
  { status: 'resolved' },
  { status: 'rejected' },
]

describe('student dashboard complaint helpers', () => {
  it('counts only the statuses present in the student complaint records', () => {
    assert.deepEqual(getStudentComplaintStatistics(complaints), {
      total: 6,
      pending: 2,
      verified: 1,
      inProgress: 1,
      resolved: 1,
      rejected: 1,
    })
  })

  it('filters by pending status, category, and search, then sorts by date', () => {
    const filtered = filterAndSortStudentComplaints(complaints, {
      searchQuery: 'library',
      statusFilter: 'pending',
      categoryFilter: 'Electrical',
      sortOrder: 'newest',
    })

    assert.deepEqual(
      filtered.map((complaint) => complaint.trackingId),
      ['CF-26-OLD']
    )
    assert.deepEqual(
      filterAndSortStudentComplaints(complaints, { sortOrder: 'oldest' })
        .filter((complaint) => complaint.createdAt)
        .slice(0, 2)
        .map((complaint) => complaint.trackingId),
      ['CF-26-OLD', 'CF-26-NEW']
    )
  })

  it('labels the existing open workflow as pending without changing stored status', () => {
    assert.equal(getStudentStatusLabel('open'), 'Pending')
  })
})
