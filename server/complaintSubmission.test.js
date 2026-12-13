import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  createComplaintRecord,
  createComplaintSubmissionHandler,
} from './complaintSubmission.js'
import {
  AuthenticationError,
  verifyFirebaseIdToken,
} from './firebaseAuth.js'

const verifiedClaims = {
  uid: 'verified-student-uid',
  email: 'verified@student.example',
  name: 'Verified Student',
}

const validBody = {
  complaintData: {
    studentName: 'Form Student',
    contactInfo: 'student@example.test',
    title: 'Broken classroom lighting',
    category: 'Electrical',
    building: 'Engineering Block A',
    locationDetails: 'Room 212',
    description: 'Several overhead lights are flickering and two are out.',
  },
  hasPhotoAttachment: false,
  photoName: null,
  aiResult: {
    available: true,
    analysis: {
      category: 'Electrical',
      priority: 'High',
      department: 'Electrical Maintenance',
      suggestedAction: 'Inspect the overhead light fixtures.',
      summary: 'Several classroom lights are malfunctioning.',
    },
    error: null,
  },
}

function createFakeFirestore({ writeError = null } = {}) {
  const documents = new Map()
  let complaintId = 0
  let lock = Promise.resolve()

  function createDocumentReference(path) {
    return {
      id: path.split('/').at(-1),
      path,
      collection(name) {
        return createCollectionReference(`${path}/${name}`)
      },
    }
  }

  function createCollectionReference(path) {
    return {
      doc(id) {
        if (id) return createDocumentReference(`${path}/${id}`)
        complaintId += 1
        return createDocumentReference(`${path}/complaint-${complaintId}`)
      },
    }
  }

  return {
    collection(name) {
      return createCollectionReference(name)
    },
    async runTransaction(callback) {
      const previousLock = lock
      let releaseLock
      lock = new Promise((resolve) => {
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
        create(reference, data) {
          writes.push({ reference, data })
        },
      }

      try {
        const result = await callback(transaction)
        if (writeError) throw writeError
        if (
          writes.some(({ reference }) => documents.has(reference.path))
        ) {
          throw new Error('Document already exists.')
        }
        for (const { reference, data } of writes) {
          documents.set(reference.path, data)
        }
        return result
      } finally {
        releaseLock()
      }
    },
    getComplaintDocuments() {
      return [...documents.entries()]
        .filter(([path]) => path.startsWith('complaints/'))
        .filter(([path]) => path.split('/').length === 2)
        .map(([path, data]) => ({ id: path.split('/')[1], data }))
    },
    getDocumentCount() {
      return documents.size
    },
  }
}

function createResponse() {
  return {
    statusCode: null,
    body: null,
    status(statusCode) {
      this.statusCode = statusCode
      return this
    },
    json(body) {
      this.body = body
      return this
    },
  }
}

function createHarness({
  tokenError = null,
  writeError = null,
  claims = verifiedClaims,
} = {}) {
  const firestore = createFakeFirestore({ writeError })
  const loggedErrors = []
  const serverTimestamp = { serverGenerated: true }
  const authClient = {
    async verifyIdToken(token, checkRevoked) {
      assert.equal(token, 'valid-test-token')
      assert.equal(checkRevoked, true)
      if (tokenError) throw tokenError
      return claims
    },
  }
  const handler = createComplaintSubmissionHandler({
    verifyToken: (header) => verifyFirebaseIdToken(header, authClient),
    saveComplaint: (principal, submission, idempotencyKey) =>
      createComplaintRecord(principal, submission, idempotencyKey, {
        firestore,
        serverTimestamp: () => serverTimestamp,
        trackingIdFactory: () => 'CF-26-TESTTRACKINGID000000',
      }),
    logError: (errorCode) => loggedErrors.push(errorCode),
  })

  return {
    handler,
    firestore,
    loggedErrors,
    serverTimestamp,
  }
}

function createRequest(
  body = validBody,
  authorization = 'Bearer valid-test-token',
  idempotencyKey = 'submission-key-000001'
) {
  const headers = {}
  if (authorization) headers.authorization = authorization
  if (idempotencyKey !== null) headers['idempotency-key'] = idempotencyKey
  return { method: 'POST', headers, body }
}

describe('secure complaint submission API', () => {
  it('rejects a missing authorization token', async () => {
    const harness = createHarness()
    const response = createResponse()

    await harness.handler(createRequest(validBody, ''), response)

    assert.equal(response.statusCode, 401)
    assert.equal(harness.firestore.getDocumentCount(), 0)
  })

  it('rejects an invalid Firebase ID token', async () => {
    const harness = createHarness({
      tokenError: Object.assign(new Error('invalid token'), {
        code: 'auth/invalid-id-token',
      }),
    })
    const response = createResponse()

    await harness.handler(createRequest(), response)

    assert.equal(response.statusCode, 401)
    assert.equal(harness.firestore.getDocumentCount(), 0)
    assert.equal(
      response.body.error,
      'The Firebase ID token is invalid or expired.'
    )
  })

  it('creates a complaint with verified identity and server-controlled fields', async () => {
    const harness = createHarness()
    const response = createResponse()

    await harness.handler(createRequest(), response)

    const [{ id, data: saved }] = harness.firestore.getComplaintDocuments()
    assert.equal(response.statusCode, 201)
    assert.deepEqual(Object.keys(response.body).sort(), [
      'complaintId',
      'replayed',
      'studentName',
      'studentNameSource',
      'trackingId',
    ])
    assert.equal(response.body.complaintId, id)
    assert.equal(response.body.trackingId, 'CF-26-TESTTRACKINGID000000')
    assert.equal(response.body.studentName, 'Verified Student')
    assert.equal(response.body.studentNameSource, 'firebase_profile')
    assert.equal(response.body.replayed, false)
    assert.equal(saved.uid, verifiedClaims.uid)
    assert.equal(saved.studentEmail, verifiedClaims.email)
    assert.equal(saved.studentName, 'Verified Student')
    assert.equal(saved.studentNameSource, 'firebase_profile')
    assert.equal(saved.status, 'open')
    assert.equal(saved.priority, undefined)
    assert.equal(saved.aiAnalysis, undefined)
    assert.equal(saved.aiAnalysisStatus, 'unavailable')
    assert.equal(saved.createdAt, harness.serverTimestamp)
    assert.equal(saved.updatedAt, harness.serverTimestamp)
    assert.equal(saved.photoUrl, null)
    assert.equal(harness.firestore.getDocumentCount(), 2)
  })

  it('uses the submitted name as self-reported when the token has no profile name', async () => {
    const harness = createHarness({
      claims: { uid: verifiedClaims.uid, email: verifiedClaims.email },
    })
    const response = createResponse()

    await harness.handler(createRequest(), response)

    const [{ data: saved }] = harness.firestore.getComplaintDocuments()
    assert.equal(saved.studentName, 'Form Student')
    assert.equal(saved.studentNameSource, 'self_reported')
    assert.equal(response.body.studentNameSource, 'self_reported')
  })

  it('rejects missing required complaint fields', async () => {
    const harness = createHarness()
    const response = createResponse()

    await harness.handler(createRequest({ complaintData: {} }), response)

    assert.equal(response.statusCode, 400)
    assert.equal(harness.firestore.getDocumentCount(), 0)
  })

  it('rejects invalid complaint and AI field values', async () => {
    const invalidBodies = [
      {
        ...validBody,
        complaintData: {
          ...validBody.complaintData,
          category: 'Unapproved category',
        },
      },
      {
        ...validBody,
        complaintData: {
          ...validBody.complaintData,
          building: 'Unknown building',
        },
      },
      {
        ...validBody,
        complaintData: {
          ...validBody.complaintData,
          contactInfo: 'not an email or phone',
        },
      },
      {
        ...validBody,
        aiResult: {
          ...validBody.aiResult,
          analysis: {
            ...validBody.aiResult.analysis,
            priority: 'Critical',
          },
        },
      },
      {
        ...validBody,
        aiResult: {
          ...validBody.aiResult,
          analysis: {
            ...validBody.aiResult.analysis,
            untrustedField: 'unexpected',
          },
        },
      },
    ]

    for (const body of invalidBodies) {
      const harness = createHarness()
      const response = createResponse()

      await harness.handler(createRequest(body), response)

      assert.equal(response.statusCode, 400)
      assert.equal(harness.firestore.getDocumentCount(), 0)
    }
  })

  it('rejects attempts to supply ownership or authorization fields', async () => {
    for (const body of [
      {
        ...validBody,
        uid: 'spoofed-uid',
        studentEmail: 'spoofed@example.test',
        role: 'admin',
      },
      {
        ...validBody,
        complaintData: {
          ...validBody.complaintData,
          uid: 'spoofed-uid',
          email: 'spoofed@example.test',
        },
      },
    ]) {
      const harness = createHarness()
      const response = createResponse()

      await harness.handler(createRequest(body), response)

      assert.equal(response.statusCode, 400)
      assert.equal(harness.firestore.getDocumentCount(), 0)
    }
  })

  it('requires a valid idempotency key', async () => {
    for (const key of [null, 'short', 'invalid key with spaces']) {
      const harness = createHarness()
      const response = createResponse()

      await harness.handler(createRequest(validBody, undefined, key), response)

      assert.equal(response.statusCode, 400)
      assert.equal(harness.firestore.getDocumentCount(), 0)
    }
  })

  it('returns the original result for a repeated matching request', async () => {
    const harness = createHarness()
    const firstResponse = createResponse()
    const retryResponse = createResponse()

    await harness.handler(createRequest(), firstResponse)
    await harness.handler(createRequest(), retryResponse)

    assert.equal(firstResponse.statusCode, 201)
    assert.equal(retryResponse.statusCode, 200)
    assert.equal(retryResponse.body.replayed, true)
    assert.equal(retryResponse.body.complaintId, firstResponse.body.complaintId)
    assert.equal(retryResponse.body.trackingId, firstResponse.body.trackingId)
    assert.equal(harness.firestore.getComplaintDocuments().length, 1)
    assert.equal(harness.firestore.getDocumentCount(), 2)
  })

  it('keeps retries idempotent when verified profile claims change', async () => {
    const claims = { ...verifiedClaims }
    const harness = createHarness({ claims })
    const firstResponse = createResponse()
    const retryResponse = createResponse()

    await harness.handler(createRequest(), firstResponse)
    claims.name = 'Updated Profile Name'
    claims.email = 'updated@student.example'
    await harness.handler(createRequest(), retryResponse)

    assert.equal(retryResponse.statusCode, 200)
    assert.equal(retryResponse.body.replayed, true)
    assert.equal(retryResponse.body.complaintId, firstResponse.body.complaintId)
    assert.equal(retryResponse.body.studentName, 'Verified Student')
    assert.equal(harness.firestore.getComplaintDocuments().length, 1)
  })

  it('serializes concurrent duplicate requests into one complaint', async () => {
    const harness = createHarness()
    const responses = [createResponse(), createResponse()]

    await Promise.all(
      responses.map((response) =>
        harness.handler(createRequest(), response)
      )
    )

    assert.equal(harness.firestore.getComplaintDocuments().length, 1)
    assert.deepEqual(
      responses.map((response) => response.body.complaintId),
      [responses[0].body.complaintId, responses[0].body.complaintId]
    )
    assert.deepEqual(
      responses.map((response) => response.body.replayed).sort(),
      [false, true]
    )
  })

  it('rejects reusing a key for different complaint content', async () => {
    const harness = createHarness()
    const firstResponse = createResponse()
    const conflictResponse = createResponse()

    await harness.handler(createRequest(), firstResponse)
    await harness.handler(
      createRequest(
        {
          ...validBody,
          complaintData: {
            ...validBody.complaintData,
            title: 'Different classroom lighting issue',
          },
        },
        undefined,
        'submission-key-000001'
      ),
      conflictResponse
    )

    assert.equal(conflictResponse.statusCode, 409)
    assert.equal(harness.firestore.getComplaintDocuments().length, 1)
  })

  it('does not trust client AI output for persisted priority or analysis', async () => {
    const harness = createHarness()
    const response = createResponse()

    await harness.handler(createRequest(), response)

    const [{ data: saved }] = harness.firestore.getComplaintDocuments()
    assert.equal(saved.priority, undefined)
    assert.equal(saved.aiAnalysis, undefined)
    assert.equal(saved.aiAnalysisStatus, 'unavailable')
  })

  it('returns a safe server error when the Firestore transaction fails', async () => {
    const harness = createHarness({
      writeError: Object.assign(new Error('internal Firestore details'), {
        code: 'firestore/unavailable',
      }),
    })
    const response = createResponse()

    await harness.handler(createRequest(), response)

    assert.equal(response.statusCode, 500)
    assert.deepEqual(response.body, {
      error: 'Unable to submit the complaint right now. Please try again.',
    })
    assert.equal(
      JSON.stringify(response.body).includes('internal Firestore'),
      false
    )
    assert.deepEqual(harness.loggedErrors, ['firestore/unavailable'])
    assert.equal(harness.firestore.getDocumentCount(), 0)
  })

  it('keeps authentication failures distinct from field validation errors', async () => {
    const response = createResponse()
    const handler = createComplaintSubmissionHandler({
      verifyToken: async () => {
        throw new AuthenticationError()
      },
      saveComplaint: async () => {
        throw new Error('Must not write an unauthenticated complaint.')
      },
      logError: () => {},
    })

    await handler(createRequest(), response)

    assert.equal(response.statusCode, 401)
  })
})
