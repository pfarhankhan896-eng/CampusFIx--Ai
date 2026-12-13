import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { describe, it } from 'node:test'
import {
  AI_ANALYSIS_RATE_LIMIT,
  AI_ANALYSIS_RATE_WINDOW_MS,
  consumeAnalysisRateLimit,
} from './analysisRateLimit.js'

function createMemoryFirestore() {
  const documents = new Map()
  let transactionLock = Promise.resolve()

  const firestore = {
    collection(name) {
      return {
        doc(id) {
          const path = `${name}/${id}`
          return { path }
        },
      }
    },
    async runTransaction(callback) {
      const previousLock = transactionLock
      let releaseLock
      transactionLock = new Promise((resolve) => {
        releaseLock = resolve
      })
      await previousLock

      const writes = []
      const transaction = {
        async get(reference) {
          return {
            exists: documents.has(reference.path),
            data: () => documents.get(reference.path),
          }
        },
        set(reference, data) {
          writes.push({ reference, data })
        },
      }

      try {
        const result = await callback(transaction)
        for (const { reference, data } of writes) {
          documents.set(reference.path, data)
        }
        return result
      } finally {
        releaseLock()
      }
    },
    documents,
  }

  return firestore
}

describe('distributed Gemini analysis rate limit', () => {
  it('allows the configured per-user quota and rejects excess requests', async () => {
    const firestore = createMemoryFirestore()
    const options = { firestore, now: () => 0 }

    for (let index = 0; index < AI_ANALYSIS_RATE_LIMIT; index += 1) {
      const result = await consumeAnalysisRateLimit('student-uid', options)
      assert.equal(result.allowed, true)
    }

    const limited = await consumeAnalysisRateLimit('student-uid', options)
    assert.deepEqual(limited, {
      allowed: false,
      retryAfterSeconds: AI_ANALYSIS_RATE_WINDOW_MS / 1000,
    })
  })

  it('shares the quota across concurrent calls and separate instances', async () => {
    const firestore = createMemoryFirestore()
    const options = {
      firestore,
      now: () => 10_000,
      limit: 3,
    }

    const results = await Promise.all([
      consumeAnalysisRateLimit('same-user', options),
      consumeAnalysisRateLimit('same-user', options),
      consumeAnalysisRateLimit('same-user', options),
      consumeAnalysisRateLimit('same-user', options),
      consumeAnalysisRateLimit('same-user', options),
    ])

    assert.equal(results.filter((result) => result.allowed).length, 3)
    assert.equal(results.filter((result) => !result.allowed).length, 2)
    assert.equal(firestore.documents.size, 1)
  })

  it('starts a new quota window and isolates different users', async () => {
    const firestore = createMemoryFirestore()
    const options = { firestore, now: () => 0, limit: 1 }

    assert.equal(
      (await consumeAnalysisRateLimit('student-one', options)).allowed,
      true
    )
    assert.equal(
      (await consumeAnalysisRateLimit('student-two', options)).allowed,
      true
    )
    assert.equal(
      (
        await consumeAnalysisRateLimit('student-one', {
          ...options,
          now: () => AI_ANALYSIS_RATE_WINDOW_MS,
        })
      ).allowed,
      true
    )
    assert.equal(firestore.documents.size, 2)
  })

  it('enforces a rolling window across fixed-minute boundaries', async () => {
    const firestore = createMemoryFirestore()
    let nowMs = AI_ANALYSIS_RATE_WINDOW_MS - 1
    const options = {
      firestore,
      now: () => nowMs,
      limit: AI_ANALYSIS_RATE_LIMIT,
    }

    for (let index = 0; index < AI_ANALYSIS_RATE_LIMIT; index += 1) {
      assert.equal(
        (await consumeAnalysisRateLimit('boundary-user', options)).allowed,
        true
      )
    }

    nowMs = AI_ANALYSIS_RATE_WINDOW_MS
    assert.deepEqual(
      await consumeAnalysisRateLimit('boundary-user', options),
      { allowed: false, retryAfterSeconds: 60 }
    )

    nowMs = AI_ANALYSIS_RATE_WINDOW_MS * 2 - 1
    assert.equal(
      (await consumeAnalysisRateLimit('boundary-user', options)).allowed,
      true
    )
  })

  it('preserves legacy requests at the old fixed-window boundary', async () => {
    const firestore = createMemoryFirestore()
    const documentId = createHash('sha256').update('legacy-user').digest('hex')
    firestore.documents.set(`aiAnalysisRateLimits/${documentId}`, {
      windowStartMs: 0,
      count: AI_ANALYSIS_RATE_LIMIT,
    })

    const result = await consumeAnalysisRateLimit('legacy-user', {
      firestore,
      now: () => AI_ANALYSIS_RATE_WINDOW_MS,
    })

    assert.equal(result.allowed, false)
    assert.deepEqual(result, { allowed: false, retryAfterSeconds: 60 })
    assert.deepEqual(
      firestore.documents.get(`aiAnalysisRateLimits/${documentId}`),
      { timestamps: Array(AI_ANALYSIS_RATE_LIMIT).fill(AI_ANALYSIS_RATE_WINDOW_MS - 1) }
    )
  })

  it('serializes concurrent requests while migrating a legacy record', async () => {
    const firestore = createMemoryFirestore()
    const uid = 'concurrent-legacy-user'
    const documentId = createHash('sha256').update(uid).digest('hex')
    firestore.documents.set(`aiAnalysisRateLimits/${documentId}`, {
      windowStartMs: 0,
      count: AI_ANALYSIS_RATE_LIMIT - 1,
    })
    const options = {
      firestore,
      now: () => AI_ANALYSIS_RATE_WINDOW_MS,
    }

    const results = await Promise.all(
      Array.from({ length: AI_ANALYSIS_RATE_LIMIT + 3 }, () =>
        consumeAnalysisRateLimit(uid, options)
      )
    )

    assert.equal(results.filter((result) => result.allowed).length, 1)
    assert.equal(results.filter((result) => !result.allowed).length, 7)
    assert.deepEqual(
      firestore.documents.get(`aiAnalysisRateLimits/${documentId}`),
      {
        timestamps: [
          ...Array(AI_ANALYSIS_RATE_LIMIT - 1).fill(
            AI_ANALYSIS_RATE_WINDOW_MS - 1
          ),
          AI_ANALYSIS_RATE_WINDOW_MS,
        ],
      }
    )
  })

  it('does not store a raw user ID in the rate-limit document path or data', async () => {
    const firestore = createMemoryFirestore()

    await consumeAnalysisRateLimit('private-user-id', {
      firestore,
      now: () => 0,
    })

    const [[path, record]] = [...firestore.documents.entries()]
    assert.equal(path.includes('private-user-id'), false)
    assert.deepEqual(record, { timestamps: [0] })
  })
})
