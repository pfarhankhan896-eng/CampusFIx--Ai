/**
 * Shared domain constants for CampusFix AI.
 * Keeping categories, statuses, and priorities in one place avoids magic strings
 * across forms, filters, badges, and backend prompts.
 */

export const COMPLAINT_CATEGORIES = [
  'Electrical',
  'Plumbing',
  'IT & Wi-Fi',
  'Classroom & Furniture',
  'Cleanliness & Sanitation',
  'Safety & Security',
  'Other',
]

export const CAMPUS_BUILDINGS = [
  'Engineering Block A',
  'Engineering Block B',
  'Central Library',
  'Science & Labs Quad',
  'North Hostel',
  'South Hostel',
  'Main Auditorium',
  'Administrative Block',
  'Campus Grounds / Outdoor',
  'Other',
]

export const COMPLAINT_STATUSES = {
  OPEN: 'open',
  IN_PROGRESS: 'in_progress',
  RESOLVED: 'resolved',
}

export const PRIORITY_LEVELS = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  URGENT: 'urgent',
}
