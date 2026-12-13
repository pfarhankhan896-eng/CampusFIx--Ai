import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createIdempotencyKey } from './complaintSubmissionClient.js'
import {
  clearPendingComplaintSubmission,
  readLocalComplaints,
  readPendingComplaintSubmission,
  runDurableComplaintSubmission,
  savePendingComplaintSubmission,
} from './complaintSubmissionStorage.js'

function createMemoryStorage() {
  const values = new Map()
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  }
}

function createAttempt(idempotencyKey = 'submission-key-000001') {
  return {
    idempotencyKey,
    complaintData: {
      studentName: 'Campus Student',
      contactInfo: 'student@example.test',
      title: 'Broken classroom lighting',
      category: 'Electrical',
      building: 'Main Academic Block',
      locationDetails: 'Room 204',
      description: 'Several ceiling lights are not working.',
    },
    hasPhotoAttachment: false,
    photoName: null,
    aiResult: null,
  }
}

function createLocalBackup() {
  return {
    id: 'local-ticket-1',
    trackingId: 'CF-26-LOCAL1',
    studentName: 'Campus Student',
    title: 'Broken classroom lighting',
    description: 'Several ceiling lights are not working.',
    category: 'Electrical',
    status: 'open',
  }
}

describe('durable complaint submission storage', () => {
  it('restores the same key and complaint data after a simulated page reload', () => {
    const storage = createMemoryStorage()
    const attempt = createAttempt()

    savePendingComplaintSubmission('student-uid', attempt, storage)

    const restoredAttempt = readPendingComplaintSubmission(
      'student-uid',
      storage
    )
    assert.deepEqual(restoredAttempt, attempt)
    const storedValue = storage.getItem(
      'campusfix_pending_submission_v1:student-uid'
    )
    assert.equal(storedValue.includes('idToken'), false)
  })

  it('clears a confirmed pending attempt and gives a new complaint a new key', () => {
    const storage = createMemoryStorage()
    let keyNumber = 0
    const cryptoProvider = {
      randomUUID: () =>
        `00000000-0000-4000-8000-${String(++keyNumber).padStart(12, '0')}`,
    }
    const firstAttempt = createAttempt(createIdempotencyKey(cryptoProvider))
    savePendingComplaintSubmission('student-uid', firstAttempt, storage)

    clearPendingComplaintSubmission(
      'student-uid',
      firstAttempt.idempotencyKey,
      storage
    )
    assert.equal(readPendingComplaintSubmission('student-uid', storage), null)

    const secondAttempt = createAttempt(createIdempotencyKey(cryptoProvider))
    assert.notEqual(secondAttempt.idempotencyKey, firstAttempt.idempotencyKey)
    savePendingComplaintSubmission('student-uid', secondAttempt, storage)
    assert.equal(
      readPendingComplaintSubmission('student-uid', storage).idempotencyKey,
      secondAttempt.idempotencyKey
    )
  })

  it('preserves one local-only backup through an ambiguous response and same-key retry', async () => {
    const storage = createMemoryStorage()
    const attempt = createAttempt()
    const cloudComplaints = new Map()
    let requestCount = 0
    const sendRequest = async () => {
      requestCount += 1
      const existing = cloudComplaints.get(attempt.idempotencyKey)
      const saved = existing || { complaintId: 'cloud-complaint-1' }
      if (!existing) cloudComplaints.set(attempt.idempotencyKey, saved)
      if (requestCount <= 2) {
        const error = new Error('Connection interrupted after server write')
        error.retryable = true
        throw error
      }
      return { ...saved, replayed: requestCount > 1 }
    }

    await assert.rejects(
      runDurableComplaintSubmission({
        uid: 'student-uid',
        attempt,
        localBackup: createLocalBackup(),
        sendRequest,
        storage,
      }),
      (error) => error.retryable === true
    )

    const backupAfterFailure = readLocalComplaints(storage)
    assert.equal(backupAfterFailure.length, 1)
    assert.equal(backupAfterFailure[0].cloudSaved, false)
    assert.equal(backupAfterFailure[0].storageMode, 'localStorage')
    assert.equal(backupAfterFailure[0].title, attempt.complaintData.title)
    assert.equal(
      backupAfterFailure[0].description,
      attempt.complaintData.description
    )

    let restoredAttempt = readPendingComplaintSubmission(
      'student-uid',
      storage
    )
    await assert.rejects(
      runDurableComplaintSubmission({
        uid: 'student-uid',
        attempt: restoredAttempt,
        localBackup: createLocalBackup(),
        sendRequest,
        storage,
      }),
      (error) => error.retryable === true
    )
    assert.equal(readLocalComplaints(storage).length, 1)

    restoredAttempt = readPendingComplaintSubmission('student-uid', storage)
    const result = await runDurableComplaintSubmission({
      uid: 'student-uid',
      attempt: restoredAttempt,
      localBackup: createLocalBackup(),
      sendRequest,
      storage,
    })

    assert.equal(result.complaintId, 'cloud-complaint-1')
    assert.equal(result.replayed, true)
    assert.equal(cloudComplaints.size, 1)
    assert.equal(readLocalComplaints(storage).length, 0)
    assert.equal(readPendingComplaintSubmission('student-uid', storage), null)
  })

  it('clears the pending attempt after a confirmed successful submission', async () => {
    const storage = createMemoryStorage()
    const attempt = createAttempt()

    await runDurableComplaintSubmission({
      uid: 'student-uid',
      attempt,
      localBackup: createLocalBackup(),
      sendRequest: async () => ({ complaintId: 'cloud-complaint-1' }),
      storage,
    })

    assert.equal(readPendingComplaintSubmission('student-uid', storage), null)
    assert.equal(readLocalComplaints(storage).length, 0)
  })

  it('does not replace a different pending attempt for the same student', () => {
    const storage = createMemoryStorage()
    savePendingComplaintSubmission(
      'student-uid',
      createAttempt('submission-key-000001'),
      storage
    )

    assert.throws(
      () =>
        savePendingComplaintSubmission(
          'student-uid',
          createAttempt('submission-key-000002'),
          storage
        ),
      /previous complaint submission is still pending/
    )
    assert.equal(
      readPendingComplaintSubmission('student-uid', storage).idempotencyKey,
      'submission-key-000001'
    )
  })

  it('stores no authentication token in a pending attempt', () => {
    const storage = createMemoryStorage()
    const attempt = {
      ...createAttempt(),
      idToken: 'must-not-be-persisted',
      authToken: 'must-not-be-persisted',
    }

    savePendingComplaintSubmission('student-uid', attempt, storage)

    const storedValue = storage.getItem(
      'campusfix_pending_submission_v1:student-uid'
    )
    assert.equal(storedValue.includes('must-not-be-persisted'), false)
    assert.equal(storedValue.includes('idToken'), false)
    assert.equal(storedValue.includes('authToken'), false)
  })
})
