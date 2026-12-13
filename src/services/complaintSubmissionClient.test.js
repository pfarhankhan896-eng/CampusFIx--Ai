import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  ComplaintSubmissionRequestError,
  createIdempotencyKey,
  submitComplaintRequest,
} from './complaintSubmissionClient.js'

const request = {
  idToken: 'firebase-id-token',
  idempotencyKey: 'submission-key-000001',
  body: { complaintData: { title: 'Broken classroom lighting' } },
}

const successPayload = {
  complaintId: 'complaint-document-id',
  trackingId: 'CF-26-TRACKING',
  studentName: 'Student Name',
  studentNameSource: 'self_reported',
  replayed: false,
}

describe('complaint submission client', () => {
  it('creates a key using cryptographic browser randomness', () => {
    const uuid = createIdempotencyKey({
      randomUUID: () => '8a32e501-2bee-46a1-a47c-fd42f2a64c82',
    })
    const randomBytesKey = createIdempotencyKey({
      getRandomValues: (bytes) => bytes.fill(15),
    })

    assert.match(uuid, /^[A-Za-z0-9_-]{16,128}$/)
    assert.equal(randomBytesKey, '0f'.repeat(24))
  })

  it('sends the Firebase token and idempotency key to the API', async () => {
    let capturedOptions
    const result = await submitComplaintRequest(request, {
      fetchImpl: async (url, options) => {
        assert.equal(url, '/api/submit-complaint')
        capturedOptions = options
        return {
          ok: true,
          status: 201,
          json: async () => successPayload,
        }
      },
    })

    assert.equal(
      capturedOptions.headers.Authorization,
      'Bearer firebase-id-token'
    )
    assert.equal(
      capturedOptions.headers['Idempotency-Key'],
      request.idempotencyKey
    )
    assert.deepEqual(result, successPayload)
  })

  it('preserves an idempotency key across an interrupted response and retry', async () => {
    const savedByKey = new Map()
    const observedKeys = []
    let calls = 0
    const fetchImpl = async (_url, options) => {
      calls += 1
      const key = options.headers['Idempotency-Key']
      observedKeys.push(key)

      if (!savedByKey.has(key)) {
        savedByKey.set(key, successPayload)
        throw new Error('Connection interrupted after server write')
      }

      return {
        ok: true,
        status: 200,
        json: async () => ({
          ...savedByKey.get(key),
          replayed: true,
        }),
      }
    }

    await assert.rejects(
      submitComplaintRequest(request, { fetchImpl }),
      (error) =>
        error instanceof ComplaintSubmissionRequestError &&
        error.retryable === true
    )

    const retryResult = await submitComplaintRequest(request, { fetchImpl })

    assert.equal(calls, 2)
    assert.deepEqual(observedKeys, [
      request.idempotencyKey,
      request.idempotencyKey,
    ])
    assert.equal(retryResult.complaintId, successPayload.complaintId)
    assert.equal(retryResult.replayed, true)
  })

  it('treats server errors as retryable and validation errors as final', async () => {
    const serverErrorFetch = async () => ({
      ok: false,
      status: 503,
      json: async () => ({ error: 'Temporary outage' }),
    })
    const validationErrorFetch = async () => ({
      ok: false,
      status: 400,
      json: async () => ({ error: 'Invalid complaint.' }),
    })

    await assert.rejects(
      submitComplaintRequest(request, { fetchImpl: serverErrorFetch }),
      (error) => error.retryable === true
    )
    await assert.rejects(
      submitComplaintRequest(request, { fetchImpl: validationErrorFetch }),
      (error) => error.retryable === false
    )
  })

  it('rejects invalid keys before making a request', async () => {
    let requested = false

    await assert.rejects(
      submitComplaintRequest(
        { ...request, idempotencyKey: 'short' },
        {
          fetchImpl: async () => {
            requested = true
          },
        }
      ),
      (error) => error instanceof ComplaintSubmissionRequestError
    )

    assert.equal(requested, false)
  })
})
