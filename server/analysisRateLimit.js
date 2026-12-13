import { createHash } from 'node:crypto'
import { getFirebaseAdminFirestore } from './firebaseAdmin.js'

export const AI_ANALYSIS_RATE_LIMIT = 5
export const AI_ANALYSIS_RATE_WINDOW_MS = 60_000

const MAX_RATE_LIMIT_HISTORY = 100

function getRecentTimestamps(record, nowMs, windowMs) {
  if (!record) return { timestamps: [], migrated: false }

  if (Array.isArray(record.timestamps)) {
    if (
      record.timestamps.length > MAX_RATE_LIMIT_HISTORY ||
      record.timestamps.some(
        (timestamp) => !Number.isSafeInteger(timestamp) || timestamp < 0
      )
    ) {
      throw new Error('The analysis rate-limit record is invalid.')
    }

    return {
      timestamps: record.timestamps.filter(
        (timestamp) => timestamp > nowMs - windowMs
      ),
      migrated: false,
    }
  }

  if (
    Number.isSafeInteger(record.windowStartMs) &&
    record.windowStartMs >= 0 &&
    Number.isInteger(record.count) &&
    record.count >= 0 &&
    record.count <= MAX_RATE_LIMIT_HISTORY
  ) {
    const lastPossibleRequestMs = record.windowStartMs + windowMs - 1
    if (!Number.isSafeInteger(lastPossibleRequestMs)) {
      throw new Error('The analysis rate-limit record is invalid.')
    }

    return {
      timestamps: Array(record.count)
        .fill(lastPossibleRequestMs)
        .filter((timestamp) => timestamp > nowMs - windowMs),
      migrated: true,
    }
  }

  throw new Error('The analysis rate-limit record is invalid.')
}

export async function consumeAnalysisRateLimit(
  uid,
  {
    firestore,
    now = Date.now,
    limit = AI_ANALYSIS_RATE_LIMIT,
    windowMs = AI_ANALYSIS_RATE_WINDOW_MS,
  } = {}
) {
  if (typeof uid !== 'string' || !uid) {
    throw new Error('A verified user ID is required for analysis rate limiting.')
  }
  if (
    typeof limit !== 'number' ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    typeof windowMs !== 'number' ||
    !Number.isInteger(windowMs) ||
    windowMs < 1 ||
    typeof now !== 'function'
  ) {
    throw new Error('Invalid analysis rate-limit configuration.')
  }

  const nowMs = now()
  if (!Number.isFinite(nowMs)) {
    throw new Error('The analysis rate-limit clock is invalid.')
  }

  const documentId = createHash('sha256').update(uid).digest('hex')
  const db = firestore ?? getFirebaseAdminFirestore()
  const rateLimitRef = db
    .collection('aiAnalysisRateLimits')
    .doc(documentId)

  return db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(rateLimitRef)
    const record = snapshot.exists ? snapshot.data() : null
    const { timestamps, migrated } = getRecentTimestamps(
      record,
      nowMs,
      windowMs
    )

    if (timestamps.length >= limit) {
      if (migrated) transaction.set(rateLimitRef, { timestamps })
      const oldestTimestamp = Math.min(...timestamps)
      return {
        allowed: false,
        retryAfterSeconds: Math.max(
          1,
          Math.ceil((oldestTimestamp + windowMs - nowMs) / 1000)
        ),
      }
    }

    transaction.set(rateLimitRef, {
      timestamps: [...timestamps, nowMs],
    })
    return { allowed: true, retryAfterSeconds: 0 }
  })
}
