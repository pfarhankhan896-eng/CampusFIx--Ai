import {
  addDoc,
  collection,
  doc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore'
import { COMPLAINT_STATUSES } from '../utilities/constants'
import { db, isFirebaseConfigured } from './firebase'

const COMPLAINTS_COLLECTION = 'complaints'

const FIRESTORE_ERROR_MESSAGES = {
  'permission-denied':
    'Firestore permission denied. Publish the Firestore Security Rules in Firebase Console and verify you are signed in.',
  unavailable:
    'Firestore service is temporarily unavailable. Check your internet connection.',
  unauthenticated: 'You must be signed in to save complaints to Firestore.',
}

export function getFirestoreErrorMessage(error) {
  if (!error) return 'Could not communicate with Firestore.'
  if (error.code && FIRESTORE_ERROR_MESSAGES[error.code]) {
    return FIRESTORE_ERROR_MESSAGES[error.code]
  }
  return error.message || 'Could not communicate with Firestore.'
}

function getTimestampMillis(value) {
  if (!value) return 0
  if (typeof value?.toMillis === 'function') return value.toMillis()
  if (typeof value?.toDate === 'function') return value.toDate().getTime()
  const parsed = new Date(value).getTime()
  return Number.isNaN(parsed) ? 0 : parsed
}

function mapFirestoreComplaint(docSnapshot) {
  const data = docSnapshot.data()
  return {
    id: docSnapshot.id,
    firestoreId: docSnapshot.id,
    trackingId: data.trackingId,
    uid: data.uid,
    studentEmail: data.studentEmail || '',
    studentNameSource:
      data.studentNameSource === 'firebase_profile'
        ? 'firebase_profile'
        : 'self_reported',
    studentName: data.studentName || '',
    contactInfo: data.contactInfo || '',
    title: data.title || '',
    description: data.description || '',
    building: data.building || '',
    locationDetails: data.locationDetails || '',
    category: data.category || '',
    hasPhotoAttachment: Boolean(data.hasPhotoAttachment),
    photoName: data.photoName || null,
    photoUrl: data.photoUrl || null,
    photoDataUrl: null,
    priority: null,
    aiAnalysis: null,
    aiAnalysisStatus: 'unavailable',
    status: data.status || COMPLAINT_STATUSES.OPEN,
    storageMode: 'firestore',
    createdAt: data.createdAt || null,
    updatedAt: data.updatedAt || null,
    adminRemarks:
      typeof data.adminRemarks === 'string' ? data.adminRemarks : null,
    resolutionRemarks:
      typeof data.resolutionRemarks === 'string'
        ? data.resolutionRemarks
        : null,
    activityHistory: Array.isArray(data.activityHistory)
      ? data.activityHistory
      : null,
  }
}

/**
 * Save a complaint document to Firestore under the authenticated student's UID.
 * Intentionally excludes base64 image data until Firebase Storage is configured.
 */
export async function createFirestoreComplaint({
  trackingId,
  uid,
  studentEmail = '',
  complaintData,
  hasPhotoAttachment = false,
  photoName = null,
  aiResult = null,
}) {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase Firestore is not configured.')
  }
  if (!uid) {
    throw new Error('Authenticated user UID is required to save to Firestore.')
  }

  const hasValidAi = Boolean(aiResult?.available && aiResult?.analysis)

  const payload = {
    trackingId,
    uid,
    studentEmail: String(studentEmail || '').trim(),
    studentName: complaintData.studentName.trim(),
    contactInfo: complaintData.contactInfo?.trim() || '',
    title: complaintData.title.trim(),
    description: complaintData.description.trim(),
    building: complaintData.building,
    locationDetails: complaintData.locationDetails.trim(),
    category: complaintData.category,
    hasPhotoAttachment: Boolean(hasPhotoAttachment),
    photoName: photoName || null,
    photoUrl: null,
    status: COMPLAINT_STATUSES.OPEN,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...(hasValidAi
      ? {
          priority: aiResult.analysis.priority,
          aiAnalysis: aiResult.analysis,
          aiAnalysisStatus: 'completed',
        }
      : {
          aiAnalysisStatus: 'unavailable',
        }),
  }

  const docRef = await addDoc(collection(db, COMPLAINTS_COLLECTION), payload)

  return {
    ...payload,
    id: docRef.id,
    firestoreId: docRef.id,
    photoDataUrl: null,
    priority: hasValidAi ? aiResult.analysis.priority : null,
    aiAnalysis: hasValidAi ? aiResult.analysis : null,
    aiAnalysisStatus: hasValidAi ? 'completed' : 'unavailable',
    aiError: hasValidAi ? null : aiResult?.error || null,
    storageMode: 'firestore',
    createdAt: new Date().toISOString(),
  }
}

/**
 * Fetch all complaints belonging to a single authenticated student UID.
 * Uses a single-field equality filter and sorts client-side so no composite
 * Firestore index is required.
 */
export async function listStudentFirestoreComplaints(uid) {
  if (!isFirebaseConfigured || !db || !uid) {
    return []
  }

  const q = query(
    collection(db, COMPLAINTS_COLLECTION),
    where('uid', '==', uid)
  )
  const snapshot = await getDocs(q)
  const items = snapshot.docs.map(mapFirestoreComplaint)

  return items.sort(
    (a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt)
  )
}

/**
 * Subscribe to complaints owned by a single authenticated student UID.
 * The UID filter is also required by the Firestore ownership rules.
 */
export function subscribeStudentFirestoreComplaints(uid, onComplaints, onError) {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase Firestore is not configured.')
  }
  if (!uid) {
    throw new Error('Authenticated user UID is required to read complaints.')
  }

  const q = query(
    collection(db, COMPLAINTS_COLLECTION),
    where('uid', '==', uid)
  )

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map(mapFirestoreComplaint)
      items.sort(
        (a, b) =>
          getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt)
      )
      onComplaints(items)
    },
    onError
  )
}

const ALLOWED_STATUS_VALUES = new Set(Object.values(COMPLAINT_STATUSES))

/**
 * Fetch all campus complaints from Firestore for authorized admins.
 * Firestore security rules reject this query for non-admin accounts.
 */
export async function listAllFirestoreComplaints() {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase Firestore is not configured.')
  }

  const snapshot = await getDocs(collection(db, COMPLAINTS_COLLECTION))
  const items = snapshot.docs.map(mapFirestoreComplaint)

  return items.sort(
    (a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt)
  )
}

/**
 * Update a complaint's workflow status in Firestore (admin-only per rules).
 * Only updates `status` and `updatedAt` (serverTimestamp).
 */
export async function updateFirestoreComplaintStatus(complaintId, nextStatus) {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase Firestore is not configured.')
  }
  if (!complaintId) {
    throw new Error('Complaint document ID is required.')
  }
  if (!ALLOWED_STATUS_VALUES.has(nextStatus)) {
    throw new Error(`Invalid complaint status: ${nextStatus}`)
  }

  const complaintRef = doc(db, COMPLAINTS_COLLECTION, complaintId)
  await updateDoc(complaintRef, {
    status: nextStatus,
    updatedAt: serverTimestamp(),
  })

  return {
    id: complaintId,
    status: nextStatus,
    updatedAt: new Date().toISOString(),
  }
}
