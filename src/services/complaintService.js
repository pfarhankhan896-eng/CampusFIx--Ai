import { COMPLAINT_STATUSES } from '../utilities/constants'
import { generateTrackingId } from '../utilities/trackingId'
import { isFirebaseConfigured } from './firebase'
import {
  createFirestoreComplaint,
  getFirestoreErrorMessage,
  listStudentFirestoreComplaints,
} from './firestoreComplaintService'

const STORAGE_KEY = 'campusfix_complaints_v1'

/**
 * Safely read all stored complaints from browser localStorage.
 * Existing localStorage complaints are preserved untouched when Firestore is active.
 */
function readStoredComplaints() {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeStoredComplaints(complaints) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(complaints))
  } catch (error) {
    if (error?.name === 'QuotaExceededError') {
      throw new Error(
        'Browser storage is full. Please remove or upload a smaller photo.'
      )
    }
    throw new Error('Unable to save complaint to local browser storage.')
  }
}

/**
 * Downscale and encode an uploaded image to a compact Data URL for localStorage/session preview.
 * Never sent to Firestore (reserved for Firebase Storage in a later stage).
 */
function encodeImageForPrototype(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read the selected image.'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => resolve(String(reader.result))
      img.onload = () => {
        const maxDimension = 720
        const scale = Math.min(
          1,
          maxDimension / Math.max(img.width || 1, img.height || 1)
        )
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.round(img.width * scale))
        canvas.height = Math.max(1, Math.round(img.height * scale))
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(String(reader.result))
          return
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', 0.72))
      }
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
}

function mergeComplaints(firestoreItems, localItems) {
  const seen = new Set()
  const merged = []

  for (const item of firestoreItems) {
    const key = item.trackingId?.toUpperCase() || item.id
    if (!seen.has(key)) {
      seen.add(key)
      merged.push(item)
    }
  }

  for (const item of localItems) {
    const key = item.trackingId?.toUpperCase() || item.id
    if (!seen.has(key)) {
      seen.add(key)
      merged.push(item)
    }
  }

  return merged
}

/**
 * Load complaints from Firestore (for the signed-in student UID) alongside
 * any preserved localStorage complaints, reporting Firestore errors explicitly.
 *
 * @param {{ uid?: string }} [options]
 * @returns {Promise<{ complaints: Array, cloudError: string | null }>}
 */
export async function loadComplaintsWithStatus(options = {}) {
  const { uid } = options
  const allLocalItems = readStoredComplaints()
  const localItems = uid
    ? allLocalItems.filter((item) => !item.uid || item.uid === uid)
    : allLocalItems

  if (!isFirebaseConfigured || !uid) {
    return {
      complaints: localItems,
      cloudError: null,
    }
  }

  try {
    const firestoreItems = await listStudentFirestoreComplaints(uid)
    return {
      complaints: mergeComplaints(firestoreItems, localItems),
      cloudError: null,
    }
  } catch (error) {
    return {
      complaints: localItems,
      cloudError: getFirestoreErrorMessage(error),
    }
  }
}

/**
 * List complaints (Firestore for signed-in student + preserved localStorage items).
 * @param {{ uid?: string }} [options]
 * @returns {Promise<Array>}
 */
export async function listComplaints(options = {}) {
  const { complaints } = await loadComplaintsWithStatus(options)
  return complaints
}

/**
 * Look up a single complaint by its tracking ID.
 * @param {string} trackingId
 * @param {{ uid?: string }} [options]
 * @returns {Promise<{ complaint: object | null, cloudError: string | null }>}
 */
export async function findComplaintByTrackingId(trackingId, options = {}) {
  const normalized = String(trackingId || '').trim().toUpperCase()
  if (!normalized) return { complaint: null, cloudError: null }

  const { complaints, cloudError } = await loadComplaintsWithStatus(options)
  const complaint =
    complaints.find((item) => item.trackingId?.toUpperCase() === normalized) ||
    null

  return { complaint, cloudError }
}

/**
 * Backwards-compatible tracking ID lookup helper.
 * @param {string} trackingId
 * @param {{ uid?: string }} [options]
 * @returns {Promise<object|null>}
 */
export async function getComplaintByTrackingId(trackingId, options = {}) {
  const { complaint } = await findComplaintByTrackingId(trackingId, options)
  return complaint
}

/**
 * Create and persist a student complaint.
 * Saves to Firestore when configured & authenticated (without base64 photo data).
 * If Firestore fails, preserves the complaint locally in localStorage and returns
 * cloudSaved: false with the exact error message so the UI never claims cloud success.
 *
 * @param {object} complaintData
 * @param {File|null} imageFile
 * @param {{ uid?: string, email?: string }} [authUser]
 * @returns {Promise<object>}
 */
export async function createComplaint(
  complaintData,
  imageFile = null,
  authUser = null,
  aiResult = null
) {
  const existingLocal = readStoredComplaints()
  const existingIds = existingLocal
    .map((item) => item.trackingId)
    .filter(Boolean)

  let knownFirestoreIds = []
  if (isFirebaseConfigured && authUser?.uid) {
    try {
      const cloudItems = await listStudentFirestoreComplaints(authUser.uid)
      knownFirestoreIds = cloudItems
        .map((item) => item.trackingId)
        .filter(Boolean)
    } catch {
      // Ignore pre-check read failures; creation still attempts Firestore write below.
    }
  }

  const trackingId = generateTrackingId([...existingIds, ...knownFirestoreIds])

  let photoDataUrl = null
  const photoName = imageFile ? imageFile.name : null

  if (imageFile) {
    photoDataUrl = await encodeImageForPrototype(imageFile)
  }

  const hasValidAi = Boolean(aiResult?.available && aiResult?.analysis)
  const aiFields = {
    priority: hasValidAi ? aiResult.analysis.priority : null,
    aiAnalysis: hasValidAi ? aiResult.analysis : null,
    aiAnalysisStatus: hasValidAi ? 'completed' : 'unavailable',
    aiError: hasValidAi ? null : aiResult?.error || null,
  }

  if (isFirebaseConfigured && authUser?.uid) {
    try {
      const cloudRecord = await createFirestoreComplaint({
        trackingId,
        uid: authUser.uid,
        studentEmail: authUser.email || '',
        complaintData,
        hasPhotoAttachment: Boolean(imageFile),
        photoName,
        aiResult,
      })

      return {
        ...cloudRecord,
        ...aiFields,
        photoDataUrl,
        cloudSaved: true,
        cloudError: null,
      }
    } catch (error) {
      const cloudError = getFirestoreErrorMessage(error)
      const localBackup = {
        id: trackingId,
        trackingId,
        uid: authUser.uid,
        studentEmail: authUser.email || '',
        studentName: complaintData.studentName.trim(),
        contactInfo: complaintData.contactInfo?.trim() || '',
        title: complaintData.title.trim(),
        description: complaintData.description.trim(),
        building: complaintData.building,
        locationDetails: complaintData.locationDetails.trim(),
        category: complaintData.category,
        hasPhotoAttachment: Boolean(imageFile),
        photoDataUrl,
        photoName,
        photoUrl: null,
        ...aiFields,
        status: COMPLAINT_STATUSES.OPEN,
        storageMode: 'localStorage_fallback',
        cloudSaved: false,
        cloudError,
        createdAt: new Date().toISOString(),
      }

      writeStoredComplaints([localBackup, ...existingLocal])
      return localBackup
    }
  }

  const localComplaint = {
    id: trackingId,
    trackingId,
    uid: authUser?.uid || null,
    studentName: complaintData.studentName.trim(),
    contactInfo: complaintData.contactInfo?.trim() || '',
    title: complaintData.title.trim(),
    description: complaintData.description.trim(),
    building: complaintData.building,
    locationDetails: complaintData.locationDetails.trim(),
    category: complaintData.category,
    hasPhotoAttachment: Boolean(imageFile),
    photoDataUrl,
    photoName,
    photoUrl: null,
    ...aiFields,
    status: COMPLAINT_STATUSES.OPEN,
    storageMode: 'localStorage',
    cloudSaved: false,
    cloudError: 'Firebase Firestore is not configured or user is not signed in.',
    createdAt: new Date().toISOString(),
  }

  writeStoredComplaints([localComplaint, ...existingLocal])
  return localComplaint
}
