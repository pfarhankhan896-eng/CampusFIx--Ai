import { COMPLAINT_STATUSES } from '../utilities/constants'
import { generateTrackingId } from '../utilities/trackingId'

const STORAGE_KEY = 'campusfix_complaints_v1'

/**
 * Safely read all stored complaints from browser localStorage.
 * Separated here so swapping to Firestore queries later only touches this file.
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
 * Downscale and encode an uploaded image to a compact Data URL for localStorage.
 * Later, this will be replaced by Firebase Storage uploadBytes() + getDownloadURL().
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

/**
 * List complaints (prototype implementation backed by localStorage).
 * @returns {Promise<Array>}
 */
export async function listComplaints() {
  return readStoredComplaints()
}

/**
 * Look up a single complaint by its tracking ID.
 * @param {string} trackingId
 * @returns {Promise<object|null>}
 */
export async function getComplaintByTrackingId(trackingId) {
  const normalized = String(trackingId || '').trim().toUpperCase()
  if (!normalized) return null
  const complaints = readStoredComplaints()
  return (
    complaints.find((item) => item.trackingId?.toUpperCase() === normalized) ||
    null
  )
}

/**
 * Create and persist a student complaint (prototype localStorage adapter).
 * Keeps the same async signature that Firestore + Firebase Storage will use later.
 *
 * @param {object} complaintData
 * @param {File|null} imageFile
 * @returns {Promise<object>}
 */
export async function createComplaint(complaintData, imageFile = null) {
  const existing = readStoredComplaints()
  const existingIds = existing.map((item) => item.trackingId).filter(Boolean)
  const trackingId = generateTrackingId(existingIds)

  let photoDataUrl = null
  let photoName = null

  if (imageFile) {
    photoDataUrl = await encodeImageForPrototype(imageFile)
    photoName = imageFile.name
  }

  const newComplaint = {
    id: trackingId,
    trackingId,
    studentName: complaintData.studentName.trim(),
    contactInfo: complaintData.contactInfo?.trim() || '',
    title: complaintData.title.trim(),
    description: complaintData.description.trim(),
    building: complaintData.building,
    locationDetails: complaintData.locationDetails.trim(),
    category: complaintData.category,
    photoDataUrl,
    photoName,
    status: COMPLAINT_STATUSES.OPEN,
    storageMode: 'localStorage',
    createdAt: new Date().toISOString(),
  }

  writeStoredComplaints([newComplaint, ...existing])
  return newComplaint
}
