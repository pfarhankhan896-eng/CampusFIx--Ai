import { createHash, randomBytes } from 'node:crypto'
import { FieldValue } from 'firebase-admin/firestore'
import {
  CAMPUS_BUILDINGS,
  COMPLAINT_CATEGORIES,
  COMPLAINT_STATUSES,
} from '../src/utilities/constants.js'
import { getFirebaseAdminFirestore } from './firebaseAdmin.js'
import {
  AuthenticationError,
  verifyFirebaseIdToken,
} from './firebaseAuth.js'

const ALLOWED_SUBMISSION_FIELDS = new Set([
  'complaintData',
  'hasPhotoAttachment',
  'photoName',
  'aiResult',
])
const ALLOWED_COMPLAINT_FIELDS = new Set([
  'studentName',
  'contactInfo',
  'title',
  'category',
  'building',
  'locationDetails',
  'description',
])
const ALLOWED_AI_RESULT_FIELDS = new Set(['available', 'analysis', 'error'])
const ALLOWED_AI_ANALYSIS_FIELDS = new Set([
  'category',
  'priority',
  'department',
  'suggestedAction',
  'summary',
])
const ALLOWED_PRIORITIES = new Set(['Low', 'Medium', 'High'])

function removeControlCharacters(
  value,
  { preserveNewlines = false, replacement = ' ' } = {}
) {
  let cleaned = ''
  for (const character of value) {
    const code = character.charCodeAt(0)
    if (code <= 0x1f || code === 0x7f) {
      if (preserveNewlines && (code === 0x0a || code === 0x0d)) {
        cleaned += '\n'
      } else if (!preserveNewlines) {
        cleaned += replacement
      }
    } else {
      cleaned += character
    }
  }
  return cleaned
}

export class ComplaintSubmissionValidationError extends Error {
  constructor(message) {
    super(message)
    this.name = 'ComplaintSubmissionValidationError'
    this.statusCode = 400
  }
}

export class IdempotencyKeyConflictError extends Error {
  constructor() {
    super('This submission key has already been used for different complaint details.')
    this.name = 'IdempotencyKeyConflictError'
    this.statusCode = 409
  }
}

export function validateIdempotencyKey(value) {
  if (
    typeof value !== 'string' ||
    !/^[A-Za-z0-9_-]{16,128}$/.test(value)
  ) {
    throw new ComplaintSubmissionValidationError(
      'A valid Idempotency-Key header is required.'
    )
  }
  return value
}

function assertOnlyAllowedFields(value, allowedFields, label) {
  for (const field of Object.keys(value)) {
    if (!allowedFields.has(field)) {
      throw new ComplaintSubmissionValidationError(
        `Unsupported ${label} field.`
      )
    }
  }
}

function parseRequestBody(rawBody) {
  let body = rawBody
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body)
    } catch {
      throw new ComplaintSubmissionValidationError('Invalid JSON request body.')
    }
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ComplaintSubmissionValidationError(
      'A complaint submission object is required.'
    )
  }

  return body
}

function cleanSingleLine(value, fieldName, { optional = false } = {}) {
  if (value === undefined && optional) return ''
  if (typeof value !== 'string') {
    throw new ComplaintSubmissionValidationError(
      `${fieldName} must be a string.`
    )
  }

  return removeControlCharacters(value)
    .replace(/\s+/g, ' ')
    .trim()
}

function cleanDescription(value) {
  if (typeof value !== 'string') {
    throw new ComplaintSubmissionValidationError(
      'Description must be a string.'
    )
  }

  return removeControlCharacters(value, { preserveNewlines: true })
    .replace(/\r\n?/g, '\n')
    .trim()
}

function assertLength(value, fieldName, min, max) {
  if (value.length < min || value.length > max) {
    throw new ComplaintSubmissionValidationError(
      `${fieldName} must be between ${min} and ${max} characters.`
    )
  }
}

function sanitizePhotoName(value, hasPhotoAttachment) {
  if (!hasPhotoAttachment || value == null) return null
  if (typeof value !== 'string') {
    throw new ComplaintSubmissionValidationError(
      'Photo name must be a string.'
    )
  }

  const fileName = removeControlCharacters(value, { replacement: '' })
    .replace(/\\/g, '/')
    .split('/')
    .pop()
    .trim()

  if (fileName.length > 255) {
    throw new ComplaintSubmissionValidationError(
      'Photo name must be 255 characters or fewer.'
    )
  }

  return fileName || null
}

function validateClientAiResult(rawAiResult) {
  if (rawAiResult === undefined || rawAiResult === null) return null
  if (
    typeof rawAiResult !== 'object' ||
    Array.isArray(rawAiResult) ||
    Object.keys(rawAiResult).some(
      (field) => !ALLOWED_AI_RESULT_FIELDS.has(field)
    ) ||
    typeof rawAiResult.available !== 'boolean'
  ) {
    throw new ComplaintSubmissionValidationError(
      'AI analysis result has an invalid shape.'
    )
  }

  if (
    rawAiResult.error !== undefined &&
    rawAiResult.error !== null &&
    (typeof rawAiResult.error !== 'string' || rawAiResult.error.length > 500)
  ) {
    throw new ComplaintSubmissionValidationError(
      'AI analysis error text must be 500 characters or fewer.'
    )
  }

  if (!rawAiResult.available) {
    if (
      rawAiResult.analysis !== undefined &&
      rawAiResult.analysis !== null
    ) {
      throw new ComplaintSubmissionValidationError(
        'Unavailable AI analysis cannot include analysis fields.'
      )
    }
    return null
  }

  const analysis = rawAiResult.analysis
  if (
    !analysis ||
    typeof analysis !== 'object' ||
    Array.isArray(analysis) ||
    Object.keys(analysis).some(
      (field) => !ALLOWED_AI_ANALYSIS_FIELDS.has(field)
    ) ||
    [...ALLOWED_AI_ANALYSIS_FIELDS].some(
      (field) => typeof analysis[field] !== 'string'
    )
  ) {
    throw new ComplaintSubmissionValidationError(
      'AI analysis fields have an invalid shape.'
    )
  }

  const cleanedAnalysis = {
    category: cleanSingleLine(analysis.category, 'AI category'),
    priority: cleanSingleLine(analysis.priority, 'AI priority'),
    department: cleanSingleLine(analysis.department, 'AI department'),
    suggestedAction: cleanSingleLine(
      analysis.suggestedAction,
      'AI suggested action'
    ),
    summary: cleanSingleLine(analysis.summary, 'AI summary'),
  }

  if (
    !COMPLAINT_CATEGORIES.includes(cleanedAnalysis.category) ||
    !ALLOWED_PRIORITIES.has(cleanedAnalysis.priority) ||
    cleanedAnalysis.department.length < 2 ||
    cleanedAnalysis.department.length > 120 ||
    cleanedAnalysis.suggestedAction.length < 5 ||
    cleanedAnalysis.suggestedAction.length > 400 ||
    cleanedAnalysis.summary.length < 5 ||
    cleanedAnalysis.summary.length > 400
  ) {
    throw new ComplaintSubmissionValidationError(
      'AI analysis fields contain invalid values.'
    )
  }

  return cleanedAnalysis
}

export function validateComplaintSubmission(rawBody, principal) {
  const body = parseRequestBody(rawBody)
  assertOnlyAllowedFields(body, ALLOWED_SUBMISSION_FIELDS, 'submission')

  if (
    !body.complaintData ||
    typeof body.complaintData !== 'object' ||
    Array.isArray(body.complaintData)
  ) {
    throw new ComplaintSubmissionValidationError(
      'Complaint details are required.'
    )
  }
  assertOnlyAllowedFields(
    body.complaintData,
    ALLOWED_COMPLAINT_FIELDS,
    'complaint'
  )

  const complaintData = body.complaintData
  const submittedStudentName = cleanSingleLine(
    complaintData.studentName,
    'Student name'
  )
  const contactInfo = cleanSingleLine(complaintData.contactInfo, 'Contact info', {
    optional: true,
  })
  const title = cleanSingleLine(complaintData.title, 'Title')
  const category = cleanSingleLine(complaintData.category, 'Category')
  const building = cleanSingleLine(complaintData.building, 'Building')
  const locationDetails = cleanSingleLine(
    complaintData.locationDetails,
    'Location details'
  )
  const description = cleanDescription(complaintData.description)

  assertLength(submittedStudentName, 'Student name', 2, 120)
  assertLength(contactInfo, 'Contact info', 0, 120)
  assertLength(title, 'Title', 5, 200)
  assertLength(description, 'Description', 15, 3000)
  assertLength(building, 'Building', 1, 120)
  assertLength(locationDetails, 'Location details', 3, 200)

  if (!COMPLAINT_CATEGORIES.includes(category)) {
    throw new ComplaintSubmissionValidationError('Invalid complaint category.')
  }
  if (!CAMPUS_BUILDINGS.includes(building)) {
    throw new ComplaintSubmissionValidationError('Invalid campus building.')
  }
  if (
    contactInfo &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactInfo) &&
    !/^[+\d\s()-]{7,20}$/.test(contactInfo)
  ) {
    throw new ComplaintSubmissionValidationError(
      'Contact info must be a valid email or phone number.'
    )
  }

  const hasPhotoAttachment =
    body.hasPhotoAttachment === undefined ? false : body.hasPhotoAttachment
  if (typeof hasPhotoAttachment !== 'boolean') {
    throw new ComplaintSubmissionValidationError(
      'Photo attachment flag must be a boolean.'
    )
  }

  if (
    body.photoName !== undefined &&
    body.photoName !== null &&
    typeof body.photoName !== 'string'
  ) {
    throw new ComplaintSubmissionValidationError(
      'Photo name must be a string.'
    )
  }

  if (typeof principal?.uid !== 'string' || !principal.uid) {
    throw new AuthenticationError()
  }

  const studentEmail =
    typeof principal.email === 'string' ? principal.email.trim() : ''
  if (studentEmail.length > 200) {
    throw new ComplaintSubmissionValidationError(
      'Verified account email exceeds the supported length.'
    )
  }

  const profileName =
    typeof principal.claims?.name === 'string'
      ? cleanSingleLine(principal.claims.name, 'Firebase profile name')
      : ''
  const hasFirebaseProfileName =
    profileName.length >= 2 && profileName.length <= 120

  return {
    studentEmail,
    studentName: hasFirebaseProfileName ? profileName : submittedStudentName,
    submittedStudentName,
    studentNameSource: hasFirebaseProfileName
      ? 'firebase_profile'
      : 'self_reported',
    contactInfo,
    title,
    description,
    building,
    locationDetails,
    category,
    hasPhotoAttachment,
    photoName: sanitizePhotoName(body.photoName, hasPhotoAttachment),
    unverifiedAiAnalysis: validateClientAiResult(body.aiResult),
  }
}

export function generateServerTrackingId(date = new Date()) {
  const yearSuffix = String(date.getFullYear()).slice(-2)
  const token = randomBytes(12).toString('hex').toUpperCase()
  return `CF-${yearSuffix}-${token}`
}

export async function createComplaintRecord(
  principal,
  submission,
  idempotencyKey,
  {
    firestore,
    serverTimestamp = () => FieldValue.serverTimestamp(),
    trackingIdFactory = generateServerTrackingId,
  } = {}
) {
  const db = firestore ?? getFirebaseAdminFirestore()
  const complaintRef = db.collection('complaints').doc()
  const idempotencyRef = db
    .collection('complaintSubmissionKeys')
    .doc(principal.uid)
    .collection('keys')
    .doc(idempotencyKey)
  const trackingId = trackingIdFactory()
  const contentHash = createHash('sha256')
    .update(
      JSON.stringify({
        submittedStudentName: submission.submittedStudentName,
        contactInfo: submission.contactInfo,
        title: submission.title,
        description: submission.description,
        building: submission.building,
        locationDetails: submission.locationDetails,
        category: submission.category,
        hasPhotoAttachment: submission.hasPhotoAttachment,
        photoName: submission.photoName,
      })
    )
    .digest('hex')

  return db.runTransaction(async (transaction) => {
    const keySnapshot = await transaction.get(idempotencyRef)
    if (keySnapshot.exists) {
      const previous = keySnapshot.data()
      if (previous.contentHash !== contentHash) {
        throw new IdempotencyKeyConflictError()
      }

      return {
        complaintId: previous.complaintId,
        trackingId: previous.trackingId,
        studentName: previous.studentName,
        studentNameSource: previous.studentNameSource,
        replayed: true,
      }
    }

    const timestamp = serverTimestamp()
    const complaint = {
      trackingId,
      uid: principal.uid,
      studentEmail: submission.studentEmail,
      studentName: submission.studentName,
      studentNameSource: submission.studentNameSource,
      contactInfo: submission.contactInfo,
      title: submission.title,
      description: submission.description,
      building: submission.building,
      locationDetails: submission.locationDetails,
      category: submission.category,
      hasPhotoAttachment: submission.hasPhotoAttachment,
      photoName: submission.photoName,
      photoUrl: null,
      status: COMPLAINT_STATUSES.OPEN,
      createdAt: timestamp,
      updatedAt: timestamp,
      aiAnalysisStatus: 'unavailable',
    }

    transaction.create(complaintRef, complaint)
    transaction.create(idempotencyRef, {
      contentHash,
      complaintId: complaintRef.id,
      trackingId,
      studentName: submission.studentName,
      studentNameSource: submission.studentNameSource,
      createdAt: timestamp,
    })

    return {
      complaintId: complaintRef.id,
      trackingId,
      studentName: submission.studentName,
      studentNameSource: submission.studentNameSource,
      replayed: false,
    }
  })
}

function logSubmissionFailure(errorCode) {
  console.error('[CampusFix] Complaint submission failed.', errorCode)
}

export function createComplaintSubmissionHandler({
  verifyToken = verifyFirebaseIdToken,
  saveComplaint = createComplaintRecord,
  logError = logSubmissionFailure,
} = {}) {
  return async function submitComplaint(req, res) {
    if (req.method !== 'POST') {
      return res.status(405).json({
        error: 'Method not allowed. Use POST.',
      })
    }

    try {
      const principal = await verifyToken(req.headers?.authorization)
      const idempotencyKey = validateIdempotencyKey(
        req.headers?.['idempotency-key']
      )
      const submission = validateComplaintSubmission(req.body, principal)
      const result = await saveComplaint(
        principal,
        submission,
        idempotencyKey
      )

      if (
        typeof result?.complaintId !== 'string' ||
        typeof result?.trackingId !== 'string' ||
        typeof result?.studentName !== 'string' ||
        !['firebase_profile', 'self_reported'].includes(
          result?.studentNameSource
        ) ||
        typeof result?.replayed !== 'boolean'
      ) {
        throw new Error('Complaint storage returned an invalid result.')
      }

      return res.status(result.replayed ? 200 : 201).json({
        complaintId: result.complaintId,
        trackingId: result.trackingId,
        studentName: result.studentName,
        studentNameSource: result.studentNameSource,
        replayed: result.replayed,
      })
    } catch (error) {
      if (error instanceof AuthenticationError) {
        return res.status(401).json({ error: error.message })
      }
      if (error instanceof ComplaintSubmissionValidationError) {
        return res.status(400).json({ error: error.message })
      }
      if (error instanceof IdempotencyKeyConflictError) {
        return res.status(409).json({ error: error.message })
      }

      logError(
        typeof error?.code === 'string'
          ? error.code
          : typeof error?.name === 'string'
            ? error.name
            : 'UnknownError'
      )
      return res.status(500).json({
        error: 'Unable to submit the complaint right now. Please try again.',
      })
    }
  }
}
