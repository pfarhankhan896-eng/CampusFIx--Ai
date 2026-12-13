/**
 * Format a Date object, ISO string, or Firestore Timestamp into a readable string.
 * @param {Date|string|{toDate: () => Date}|null|undefined} value
 * @returns {string}
 */
export function formatDate(value) {
  if (!value) return '—'

  const date =
    typeof value?.toDate === 'function' ? value.toDate() : new Date(value)

  if (Number.isNaN(date.getTime())) return '—'

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}

/**
 * Format a Date object, ISO string, or Firestore Timestamp with local time.
 * @param {Date|string|{toDate: () => Date}|null|undefined} value
 * @returns {string}
 */
export function formatDateTime(value) {
  if (!value) return '—'

  const date =
    typeof value?.toDate === 'function' ? value.toDate() : new Date(value)

  if (Number.isNaN(date.getTime())) return '—'

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}
