import assert from 'node:assert/strict'
import { createHash, randomUUID } from 'node:crypto'
import { deleteApp, initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { describe, it } from 'node:test'
import {
  AI_ANALYSIS_RATE_LIMIT,
  AI_ANALYSIS_RATE_WINDOW_MS,
  consumeAnalysisRateLimit,
} from './analysisRateLimit.js'

const emulatorAvailable = Boolean(process.env.FIRESTORE_EMULATOR_HOST)

describe('Firestore emulator analysis rate limit', () => {
  it(
    'enforces the rolling quota under real concurrent Firestore transactions',
    { skip: !emulatorAvailable && 'FIRESTORE_EMULATOR_HOST is not configured' },
    async () => {
      const app = initializeApp(
        { projectId: 'demo-campusfix-rate-limit' },
        `rate-limit-test-${randomUUID()}`
      )
      const firestore = getFirestore(app)
      const uid = `rate-limit-test-${randomUUID()}`
      const documentId = createHash('sha256').update(uid).digest('hex')
      const rateLimitRef = firestore
        .collection('aiAnalysisRateLimits')
        .doc(documentId)
      let nowMs = AI_ANALYSIS_RATE_WINDOW_MS - 1

      try {
        await rateLimitRef.set({
          windowStartMs: 0,
          count: AI_ANALYSIS_RATE_LIMIT - 1,
        })
        nowMs = AI_ANALYSIS_RATE_WINDOW_MS

        const results = await Promise.all(
          Array.from({ length: AI_ANALYSIS_RATE_LIMIT + 3 }, () =>
            consumeAnalysisRateLimit(uid, {
              firestore,
              now: () => nowMs,
            })
          )
        )

        assert.equal(
          results.filter((result) => result.allowed).length,
          1
        )
        assert.equal(
          results.filter((result) => !result.allowed).length,
          AI_ANALYSIS_RATE_LIMIT + 2
        )

        nowMs = AI_ANALYSIS_RATE_WINDOW_MS * 2 - 1
        assert.equal(
          (await consumeAnalysisRateLimit(uid, {
            firestore,
            now: () => nowMs,
          })).allowed,
          true
        )
      } finally {
        await rateLimitRef.delete()
        await deleteApp(app)
      }
    }
  )
})
