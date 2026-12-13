import { COMPLAINT_STATUSES } from '../utilities/constants'
import { generateTrackingId } from '../utilities/trackingId'
import { validateAiAnalysisResult } from './aiService'
import {
  ComplaintSubmissionRequestError,
  createIdempotencyKey,
  submitComplaintRequest,
} from './complaintSubmissionClient'
import {
  readLocalComplaints as readStoredComplaints,
  runDurableComplaintSubmission,
  writeLocalComplaints as writeStoredComplaints,
} from './complaintSubmissionStorage'
import { isFirebaseConfigured } from './firebase'
import {
  getFirestoreErrorMessage,
  listStudentFirestoreComplaints,
} from './firestoreComplaintService'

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
 * Create a student complaint through the authenticated Vercel API when available.
 * Authenticated attempts keep a durable retry record and a clearly local-only
 * backup until the server confirms the submission.
 *
 * @param {object} complaintData
 * @param {File|null} imageFile
 * @param {{ uid?: string, email?: string, getIdToken?: () => Promise<string> }} [authUser]
 * @param {{ idempotencyKey?: string, hasPhotoAttachment?: boolean, photoName?: string|null }} [options]
 * @returns {Promise<object>}
 */
export async function createComplaint(
  complaintData,
  imageFile = null,
  authUser = null,
  aiResult = null,
  {
    idempotencyKey,
    hasPhotoAttachment: restoredHasPhotoAttachment = false,
    photoName: restoredPhotoName = null,
  } = {}
) {
  const existingLocal = readStoredComplaints()
  const existingIds = existingLocal
    .map((item) => item.trackingId)
    .filter(Boolean)

  const localTrackingId = generateTrackingId(existingIds)

  let photoDataUrl = null
  const photoName = imageFile?.name || restoredPhotoName || null
  const hasPhotoAttachment =
    Boolean(imageFile) || Boolean(restoredHasPhotoAttachment)

  if (imageFile) {
    photoDataUrl = await encodeImageForPrototype(imageFile)
  }

  const unverifiedAiAnalysis =
    aiResult?.available === true
      ? validateAiAnalysisResult(aiResult.analysis)
      : null
  const aiFields = {
    priority: null,
    aiAnalysis: unverifiedAiAnalysis,
    aiAnalysisStatus: unverifiedAiAnalysis ? 'unverified' : 'unavailable',
    aiError:
      !unverifiedAiAnalysis &&
      typeof aiResult?.error === 'string' &&
      aiResult.error.length <= 500
        ? aiResult.error
        : null,
  }

  const localComplaint = {
    id: localTrackingId,
    trackingId: localTrackingId,
    uid: authUser?.uid || null,
    studentNameSource: 'self_reported',
    studentName: complaintData.studentName.trim(),
    contactInfo: complaintData.contactInfo?.trim() || '',
    title: complaintData.title.trim(),
    description: complaintData.description.trim(),
    building: complaintData.building,
    locationDetails: complaintData.locationDetails.trim(),
    category: complaintData.category,
    hasPhotoAttachment,
    photoDataUrl,
    photoName,
    photoUrl: null,
    ...aiFields,
    status: COMPLAINT_STATUSES.OPEN,
    storageMode: 'localStorage',
    cloudSaved: false,
    cloudError:
      'Firebase is not configured or the user is not signed in. This complaint is stored only in this browser.',
    createdAt: new Date().toISOString(),
  }

  if (isFirebaseConfigured && authUser?.uid) {
    const submissionKey = idempotencyKey || createIdempotencyKey()
    const pendingAttempt = {
      idempotencyKey: submissionKey,
      complaintData: {
        studentName: complaintData.studentName,
        contactInfo: complaintData.contactInfo || '',
        title: complaintData.title,
        category: complaintData.category,
        building: complaintData.building,
        locationDetails: complaintData.locationDetails,
        description: complaintData.description,
      },
      hasPhotoAttachment,
      photoName,
      aiResult,
    }

    const payload = await runDurableComplaintSubmission({
      uid: authUser.uid,
      attempt: pendingAttempt,
      localBackup: localComplaint,
      sendRequest: async () => {
        if (typeof authUser.getIdToken !== 'function') {
          throw new ComplaintSubmissionRequestError(
            'Please sign in again before submitting your complaint.',
            { retryable: true }
          )
        }

        let idToken
        try {
          idToken = await authUser.getIdToken()
        } catch {
          throw new ComplaintSubmissionRequestError(
            'Could not confirm your sign-in. Retry submission with the same details.',
            { retryable: true }
          )
        }

        return submitComplaintRequest({
          idToken,
          idempotencyKey: submissionKey,
          body: {
            complaintData: pendingAttempt.complaintData,
            hasPhotoAttachment,
            photoName,
            aiResult,
          },
        })
      },
    })

    return {
      id: payload.complaintId,
      firestoreId: payload.complaintId,
      trackingId: payload.trackingId,
      uid: authUser.uid,
      studentEmail: authUser.email || '',
      studentName: payload.studentName,
      studentNameSource: payload.studentNameSource,
      contactInfo: complaintData.contactInfo?.trim() || '',
      title: complaintData.title.trim(),
      description: complaintData.description.trim(),
      building: complaintData.building,
      locationDetails: complaintData.locationDetails.trim(),
      category: complaintData.category,
      hasPhotoAttachment,
      photoName,
      photoUrl: null,
      ...aiFields,
      photoDataUrl,
      status: COMPLAINT_STATUSES.OPEN,
      storageMode: 'firestore',
      cloudSaved: true,
      cloudError: null,
      createdAt: new Date().toISOString(),
    }
  }

  writeStoredComplaints([localComplaint, ...existingLocal])
  return localComplaint
}
