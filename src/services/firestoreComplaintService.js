import {
  collection,
  getDocs,
  onSnapshot,
  orderBy,
  query,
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
    studentName: data.studentName || '',
    studentNameSource:
      data.studentNameSource === 'firebase_profile'
        ? 'firebase_profile'
        : 'self_reported',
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

/**
 * Subscribe to status changes for a complaint. Firestore rules restrict this
 * query to the complaint owner or an authorized admin.
 */
export function subscribeComplaintStatusHistory(
  complaintId,
  onHistory,
  onError
) {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase Firestore is not configured.')
  }
  if (!complaintId) {
    throw new Error('Complaint document ID is required.')
  }

  const historyQuery = query(
    collection(db, COMPLAINTS_COLLECTION, complaintId, 'statusHistory'),
    orderBy('changedAt', 'asc')
  )

  return onSnapshot(
    historyQuery,
    (snapshot) => {
      onHistory(
        snapshot.docs.map((eventSnapshot) => {
          const event = eventSnapshot.data()
          return {
            id: eventSnapshot.id,
            fromStatus: event.fromStatus || null,
            toStatus: event.toStatus || null,
            changedAt: event.changedAt || null,
            changedByUid: event.changedByUid || null,
            resolutionRemarks:
              typeof event.resolutionRemarks === 'string'
                ? event.resolutionRemarks
                : null,
          }
        })
      )
    },
    onError
  )
}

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
