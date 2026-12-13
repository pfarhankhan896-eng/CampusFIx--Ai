const LOCAL_COMPLAINTS_KEY = 'campusfix_complaints_v1'
const PENDING_SUBMISSION_KEY_PREFIX = 'campusfix_pending_submission_v1:'
const IDEMPOTENCY_KEY_PATTERN = /^[A-Za-z0-9_-]{16,128}$/
const COMPLAINT_FIELDS = [
  'studentName',
  'contactInfo',
  'title',
  'category',
  'building',
  'locationDetails',
  'description',
]
const AI_ANALYSIS_FIELDS = [
  'category',
  'priority',
  'department',
  'suggestedAction',
  'summary',
]

function getStorage(storage) {
  if (storage) return storage
  if (typeof window === 'undefined') {
    throw new Error('Browser storage is unavailable for complaint recovery.')
  }
  return window.localStorage
}

function getPendingSubmissionKey(uid) {
  if (typeof uid !== 'string' || !uid) {
    throw new Error('A signed-in student is required for complaint recovery.')
  }
  return `${PENDING_SUBMISSION_KEY_PREFIX}${encodeURIComponent(uid)}`
}

function sanitizeAiResult(aiResult) {
  if (!aiResult || typeof aiResult !== 'object') return null

  if (aiResult.available === false) {
    return {
      available: false,
      analysis: null,
      error:
        typeof aiResult.error === 'string'
          ? aiResult.error.slice(0, 500)
          : null,
    }
  }

  if (aiResult.available !== true || !aiResult.analysis) return null

  const analysis = {}
  for (const field of AI_ANALYSIS_FIELDS) {
    if (typeof aiResult.analysis[field] !== 'string') return null
    analysis[field] = aiResult.analysis[field]
  }

  return {
    available: true,
    analysis,
    error: typeof aiResult.error === 'string' ? aiResult.error.slice(0, 500) : null,
  }
}

function sanitizePendingAttempt(attempt) {
  if (
    !attempt ||
    typeof attempt !== 'object' ||
    !IDEMPOTENCY_KEY_PATTERN.test(attempt.idempotencyKey || '') ||
    typeof attempt.complaintData !== 'object' ||
    !attempt.complaintData ||
    Array.isArray(attempt.complaintData) ||
    typeof attempt.hasPhotoAttachment !== 'boolean' ||
    (attempt.photoName !== null && typeof attempt.photoName !== 'string')
  ) {
    throw new Error(
      'A pending complaint could not be safely recovered from browser storage.'
    )
  }

  const complaintData = {}
  for (const field of COMPLAINT_FIELDS) {
    if (typeof attempt.complaintData[field] !== 'string') {
      throw new Error(
        'A pending complaint could not be safely recovered from browser storage.'
      )
    }
    complaintData[field] = attempt.complaintData[field]
  }

  const aiResult = sanitizeAiResult(attempt.aiResult)
  if (attempt.aiResult != null && !aiResult) {
    throw new Error(
      'A pending complaint could not be safely recovered from browser storage.'
    )
  }

  return {
    idempotencyKey: attempt.idempotencyKey,
    complaintData,
    hasPhotoAttachment: attempt.hasPhotoAttachment,
    photoName: attempt.photoName,
    aiResult,
  }
}

export function readLocalComplaints(storage) {
  if (!storage && typeof window === 'undefined') return []
  try {
    const raw = getStorage(storage).getItem(LOCAL_COMPLAINTS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function writeLocalComplaints(complaints, storage) {
  try {
    getStorage(storage).setItem(
      LOCAL_COMPLAINTS_KEY,
      JSON.stringify(complaints)
    )
  } catch (error) {
    if (error?.name === 'QuotaExceededError') {
      throw new Error(
        'Browser storage is full. Please remove or upload a smaller photo.'
      )
    }
    throw new Error('Unable to save complaint to local browser storage.')
  }
}

export function readPendingComplaintSubmission(uid, storage) {
  const key = getPendingSubmissionKey(uid)
  let raw
  try {
    raw = getStorage(storage).getItem(key)
  } catch {
    throw new Error(
      'Unable to read the pending complaint from browser storage. Do not submit it again until storage is available.'
    )
  }
  if (!raw) return null

  let parsed
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new Error(
      'The pending complaint in browser storage is unreadable. Do not submit it again until it can be recovered.'
    )
  }

  return sanitizePendingAttempt(parsed)
}

export function savePendingComplaintSubmission(uid, attempt, storage) {
  const key = getPendingSubmissionKey(uid)
  const sanitizedAttempt = sanitizePendingAttempt(attempt)
  const resolvedStorage = getStorage(storage)
  const current = readPendingComplaintSubmission(uid, resolvedStorage)

  if (current) {
    if (current.idempotencyKey !== sanitizedAttempt.idempotencyKey) {
      throw new Error(
        'A previous complaint submission is still pending. Retry it before starting another.'
      )
    }
    if (
      JSON.stringify(current.complaintData) !==
        JSON.stringify(sanitizedAttempt.complaintData) ||
      current.hasPhotoAttachment !== sanitizedAttempt.hasPhotoAttachment ||
      current.photoName !== sanitizedAttempt.photoName
    ) {
      throw new Error(
        'The pending complaint details changed. Retry the original submission before editing it.'
      )
    }
  }

  try {
    resolvedStorage.setItem(key, JSON.stringify(sanitizedAttempt))
  } catch {
    throw new Error(
      'Unable to safely save this complaint for retry. The cloud request was not sent.'
    )
  }
  return sanitizedAttempt
}

export function clearPendingComplaintSubmission(uid, idempotencyKey, storage) {
  const key = getPendingSubmissionKey(uid)
  const current = readPendingComplaintSubmission(uid, storage)
  if (!current) return
  if (current.idempotencyKey !== idempotencyKey) {
    throw new Error(
      'A different complaint is pending; its recovery key was not cleared.'
    )
  }

  try {
    getStorage(storage).removeItem(key)
  } catch {
    throw new Error(
      'The cloud save was confirmed, but its retry record could not be cleared. Retry safely to confirm it again.'
    )
  }
}

export function upsertLocalComplaintBackup(complaint, idempotencyKey, storage) {
  const existing = readLocalComplaints(storage)
  const previous = existing.find(
    (item) => item.submissionKey === idempotencyKey
  )
  const backup = {
    ...complaint,
    id: previous?.id || complaint.id,
    trackingId: previous?.trackingId || complaint.trackingId,
    photoDataUrl: complaint.photoDataUrl || previous?.photoDataUrl || null,
    submissionKey: idempotencyKey,
    storageMode: 'localStorage',
    cloudSaved: false,
    cloudError:
      'Cloud submission is not confirmed. This is a local backup only; retry the same submission to check safely.',
  }

  writeLocalComplaints(
    [
      backup,
      ...existing.filter((item) => item.submissionKey !== idempotencyKey),
    ],
    storage
  )
  return backup
}

export function removeLocalComplaintBackup(idempotencyKey, storage) {
  const existing = readLocalComplaints(storage)
  const remaining = existing.filter(
    (item) => item.submissionKey !== idempotencyKey
  )
  if (remaining.length !== existing.length) {
    writeLocalComplaints(remaining, storage)
  }
}

export async function runDurableComplaintSubmission({
  uid,
  attempt,
  localBackup,
  sendRequest,
  storage,
}) {
  savePendingComplaintSubmission(uid, attempt, storage)
  try {
    upsertLocalComplaintBackup(
      localBackup,
      attempt.idempotencyKey,
      storage
    )
  } catch {
    const error = new Error(
      'Unable to save a local backup. The cloud request was not sent; retry with browser storage available.'
    )
    error.retryable = true
    throw error
  }

  const result = await sendRequest()

  try {
    removeLocalComplaintBackup(attempt.idempotencyKey, storage)
    clearPendingComplaintSubmission(uid, attempt.idempotencyKey, storage)
  } catch {
    const error = new Error(
      'The server may have saved this complaint, but local recovery could not be cleared. Retry safely using the same request key.'
    )
    error.retryable = true
    throw error
  }

  return result
}
