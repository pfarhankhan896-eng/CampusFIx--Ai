import { FieldValue } from 'firebase-admin/firestore'
import { COMPLAINT_STATUSES } from '../src/utilities/constants.js'
import { getFirebaseAdminFirestore } from './firebaseAdmin.js'
import {
  AdminAuthorizationError,
  requireAdmin,
} from './adminAuthorization.js'
import { AuthenticationError } from './firebaseAuth.js'

const ALLOWED_STATUSES = new Set(Object.values(COMPLAINT_STATUSES))
const ALLOWED_REQUEST_FIELDS = new Set([
  'complaintId',
  'status',
  'resolutionRemarks',
])
const MAX_REMARKS_LENGTH = 2000

function stripControlCharacters(value) {
  return [...value]
    .filter((character) => {
      const codePoint = character.codePointAt(0)
      return !(
        codePoint <= 0x08 ||
        (codePoint >= 0x0b && codePoint <= 0x1f) ||
        codePoint === 0x7f
      )
    })
    .join('')
}

export class ComplaintStatusUpdateValidationError extends Error {
  constructor(message) {
    super(message)
    this.name = 'ComplaintStatusUpdateValidationError'
    this.statusCode = 400
  }
}

export class ComplaintNotFoundError extends Error {
  constructor() {
    super('Complaint not found.')
    this.name = 'ComplaintNotFoundError'
    this.statusCode = 404
  }
}

export class InvalidComplaintStatusError extends Error {
  constructor() {
    super('The complaint has an unsupported current status.')
    this.name = 'InvalidComplaintStatusError'
    this.statusCode = 409
  }
}

function parseRequestBody(rawBody) {
  let body = rawBody
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body)
    } catch {
      throw new ComplaintStatusUpdateValidationError(
        'Invalid JSON request body.'
      )
    }
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ComplaintStatusUpdateValidationError(
      'A status update object is required.'
    )
  }

  for (const field of Object.keys(body)) {
    if (!ALLOWED_REQUEST_FIELDS.has(field)) {
      throw new ComplaintStatusUpdateValidationError(
        'Unsupported status update field.'
      )
    }
  }

  return body
}

export function validateComplaintStatusUpdate(rawBody) {
  const body = parseRequestBody(rawBody)
  const complaintId =
    typeof body.complaintId === 'string' ? body.complaintId.trim() : ''
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(complaintId)) {
    throw new ComplaintStatusUpdateValidationError(
      'A valid complaint ID is required.'
    )
  }

  if (typeof body.status !== 'string' || !ALLOWED_STATUSES.has(body.status)) {
    throw new ComplaintStatusUpdateValidationError(
      'A valid complaint status is required.'
    )
  }

  let resolutionRemarks
  if (body.resolutionRemarks !== undefined && body.resolutionRemarks !== null) {
    if (typeof body.resolutionRemarks !== 'string') {
      throw new ComplaintStatusUpdateValidationError(
        'Resolution remarks must be text.'
      )
    }

    resolutionRemarks = stripControlCharacters(
      body.resolutionRemarks.replace(/\r\n?/g, '\n')
    ).trim()

    if (resolutionRemarks.length > MAX_REMARKS_LENGTH) {
      throw new ComplaintStatusUpdateValidationError(
        `Resolution remarks must be ${MAX_REMARKS_LENGTH} characters or fewer.`
      )
    }
    if (!resolutionRemarks) resolutionRemarks = undefined
  }

  if (
    resolutionRemarks !== undefined &&
    body.status !== COMPLAINT_STATUSES.RESOLVED
  ) {
    throw new ComplaintStatusUpdateValidationError(
      'Resolution remarks can only be supplied when resolving a complaint.'
    )
  }

  return {
    complaintId,
    status: body.status,
    resolutionRemarks,
  }
}

function toISOString(value) {
  if (typeof value?.toDate === 'function') {
    return value.toDate().toISOString()
  }
  if (value instanceof Date) return value.toISOString()
  if (typeof value === 'string' && !Number.isNaN(Date.parse(value))) {
    return new Date(value).toISOString()
  }
  return null
}

export async function updateComplaintStatusRecord(
  { complaintId, status, resolutionRemarks, changedByUid },
  { firestore, serverTimestamp = () => FieldValue.serverTimestamp() } = {}
) {
  const db = firestore ?? getFirebaseAdminFirestore()
  const complaintRef = db.collection('complaints').doc(complaintId)
  const historyEventRef = complaintRef.collection('statusHistory').doc()
  const updatedAtForResponse = new Date().toISOString()

  return db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(complaintRef)
    if (!snapshot.exists) throw new ComplaintNotFoundError()

    const complaint = snapshot.data()
    const currentStatus = complaint.status
    if (!ALLOWED_STATUSES.has(currentStatus)) {
      throw new InvalidComplaintStatusError()
    }

    const previousRemarks =
      typeof complaint.resolutionRemarks === 'string'
        ? complaint.resolutionRemarks
        : undefined
    const remarksChanged =
      resolutionRemarks !== undefined &&
      resolutionRemarks !== previousRemarks

    if (currentStatus === status && !remarksChanged) {
      return {
        complaintId,
        status: currentStatus,
        changed: false,
        updatedAt: toISOString(complaint.updatedAt),
        resolutionRemarks: previousRemarks ?? null,
      }
    }

    const update = {
      status,
      updatedAt: serverTimestamp(),
    }
    const event = {
      fromStatus: currentStatus,
      toStatus: status,
      changedAt: serverTimestamp(),
      changedByUid,
    }

    if (resolutionRemarks !== undefined) {
      update.resolutionRemarks = resolutionRemarks
      event.resolutionRemarks = resolutionRemarks
    }

    transaction.update(complaintRef, update)
    transaction.create(historyEventRef, event)

    return {
      complaintId,
      status,
      changed: true,
      updatedAt: updatedAtForResponse,
      resolutionRemarks:
        resolutionRemarks !== undefined
          ? resolutionRemarks
          : previousRemarks ?? null,
    }
  })
}

function logStatusUpdateFailure(errorCode) {
  console.error('[CampusFix] Complaint status update failed.', errorCode)
}

export function createComplaintStatusUpdateHandler({
  authorizeAdmin = requireAdmin,
  updateStatus = updateComplaintStatusRecord,
  logError = logStatusUpdateFailure,
} = {}) {
  return async function updateComplaintStatus(req, res) {
    if (req.method !== 'POST') {
      return res.status(405).json({
        error: 'Method not allowed. Use POST.',
      })
    }

    try {
      const admin = await authorizeAdmin(req.headers?.authorization)
      const update = validateComplaintStatusUpdate(req.body)
      if (typeof admin?.uid !== 'string' || !admin.uid) {
        throw new AuthenticationError()
      }

      const result = await updateStatus({
        ...update,
        changedByUid: admin.uid,
      })

      return res.status(200).json(result)
    } catch (error) {
      if (error instanceof AuthenticationError) {
        return res.status(401).json({ error: error.message })
      }
      if (error instanceof AdminAuthorizationError) {
        return res.status(403).json({ error: error.message })
      }
      if (
        error instanceof ComplaintStatusUpdateValidationError ||
        error instanceof ComplaintNotFoundError ||
        error instanceof InvalidComplaintStatusError
      ) {
        return res.status(error.statusCode).json({ error: error.message })
      }

      logError(
        typeof error?.code === 'string'
          ? error.code
          : typeof error?.name === 'string'
            ? error.name
            : 'UnknownError'
      )
      return res.status(500).json({
        error: 'Unable to update the complaint right now. Please try again.',
      })
    }
  }
}
