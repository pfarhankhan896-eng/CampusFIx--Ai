import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  AdminAuthorizationError,
  requireAdmin,
} from './adminAuthorization.js'
import {
  createComplaintStatusUpdateHandler,
  ComplaintNotFoundError,
  InvalidComplaintStatusError,
  updateComplaintStatusRecord,
} from './complaintStatusUpdate.js'
import { verifyFirebaseIdToken } from './firebaseAuth.js'

const VALID_TOKEN = 'valid-firebase-token'

function createFakeFirestore(initialComplaint, { failCommit = false } = {}) {
  let complaint =
    initialComplaint === null ? null : { ...initialComplaint }
  const history = []
  let transactionCount = 0
  let eventSequence = 0

  const complaintRef = {
    collection(name) {
      assert.equal(name, 'statusHistory')
      return {
        doc() {
          eventSequence += 1
          return { id: `event-${eventSequence}` }
        },
      }
    },
  }

  const firestore = {
    collection(name) {
      assert.equal(name, 'complaints')
      return {
        doc(id) {
          assert.equal(id, 'complaint-1')
          return complaintRef
        },
      }
    },
    async runTransaction(callback) {
      transactionCount += 1
      const writes = []
      const result = await callback({
        async get(ref) {
          assert.equal(ref, complaintRef)
          return {
            exists: complaint !== null,
            data: () => (complaint ? { ...complaint } : undefined),
          }
        },
        update(ref, data) {
          assert.equal(ref, complaintRef)
          writes.push({ type: 'update', data: { ...data } })
        },
        create(ref, data) {
          assert.match(ref.id, /^event-/)
          writes.push({ type: 'create', data: { ...data } })
        },
      })

      if (failCommit) throw new Error('transaction commit failed')

      for (const write of writes) {
        if (write.type === 'update') {
          complaint = { ...complaint, ...write.data }
        } else {
          history.push(write.data)
        }
      }
      return result
    },
  }

  return {
    firestore,
    get complaint() {
      return complaint
    },
    history,
    get transactionCount() {
      return transactionCount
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

function createTestHandler({
  claims = { admin: true },
  adminRecord = null,
  initialComplaint = {
    status: 'open',
    resolutionRemarks: null,
    updatedAt: null,
  },
  failCommit = false,
} = {}) {
  const fixture = createFakeFirestore(initialComplaint, { failCommit })
  const loggedErrors = []
  const authClient = {
    async verifyIdToken(token, checkRevoked) {
      assert.equal(token, VALID_TOKEN)
      assert.equal(checkRevoked, true)
      return { uid: 'verified-admin-uid', ...claims }
    },
  }
  const handler = createComplaintStatusUpdateHandler({
    authorizeAdmin: (authorizationHeader) =>
      requireAdmin(authorizationHeader, {
        verifyToken: (header) =>
          verifyFirebaseIdToken(header, authClient),
        getAdminRecord: async (uid) => {
          assert.equal(uid, 'verified-admin-uid')
          return adminRecord
        },
      }),
    updateStatus: (input) =>
      updateComplaintStatusRecord(input, {
        firestore: fixture.firestore,
        serverTimestamp: () => ({ serverTimestamp: true }),
      }),
    logError: (code) => loggedErrors.push(code),
  })

  return { handler, fixture, loggedErrors }
}

function request(body, authorization = `Bearer ${VALID_TOKEN}`) {
  return {
    method: 'POST',
    headers: { authorization },
    body,
  }
}

describe('secure complaint status update API', () => {
  it('rejects a missing authorization token', async () => {
    const { handler, fixture } = createTestHandler()
    const response = createResponse()

    await handler(request({ complaintId: 'complaint-1', status: 'resolved' }, ''), response)

    assert.equal(response.statusCode, 401)
    assert.equal(fixture.transactionCount, 0)
  })

  it('rejects client-supplied ownership and role fields for an authorized admin', async () => {
    const { handler, fixture } = createTestHandler()
    const response = createResponse()

    await handler(
      request({
        complaintId: 'complaint-1',
        status: 'resolved',
        uid: 'forged-student',
        email: 'forged@example.test',
        role: 'admin',
      }),
      response
    )

    assert.equal(response.statusCode, 400)
    assert.equal(fixture.transactionCount, 0)
  })

  it('rejects an invalid Firebase ID token', async () => {
    const response = createResponse()
    const authClient = {
      async verifyIdToken() {
        throw Object.assign(new Error('invalid token'), {
          code: 'auth/invalid-id-token',
        })
      },
    }
    let updateCalled = false
    const invalidTokenHandler = createComplaintStatusUpdateHandler({
      authorizeAdmin: (authorizationHeader) =>
        requireAdmin(authorizationHeader, {
          verifyToken: (header) =>
            verifyFirebaseIdToken(header, authClient),
          getAdminRecord: async () => null,
        }),
      updateStatus: async () => {
        updateCalled = true
      },
      logError: () => {},
    })

    await invalidTokenHandler(
      request({ complaintId: 'complaint-1', status: 'resolved' }),
      response
    )

    assert.equal(response.statusCode, 401)
    assert.equal(updateCalled, false)
  })

  it('rejects a student even if the request supplies a forged admin identity', async () => {
    const { handler, fixture } = createTestHandler({ claims: {} })
    const response = createResponse()

    await handler(
      request({
        complaintId: 'complaint-1',
        status: 'resolved',
        adminUid: 'forged-admin',
        email: 'forged@example.test',
      }),
      response
    )

    assert.equal(response.statusCode, 403)
    assert.equal(response.body.error, new AdminAuthorizationError().message)
    assert.equal(fixture.transactionCount, 0)
  })

  it('rejects an inactive admin document', async () => {
    const { handler, fixture } = createTestHandler({
      claims: { admin: true },
      adminRecord: { active: false },
    })
    const response = createResponse()

    await handler(
      request({ complaintId: 'complaint-1', status: 'resolved' }),
      response
    )

    assert.equal(response.statusCode, 403)
    assert.equal(fixture.transactionCount, 0)
  })

  it('rejects an admin with an inactive token claim', async () => {
    const { handler, fixture } = createTestHandler({
      claims: { admin: true, active: false },
    })
    const response = createResponse()

    await handler(
      request({ complaintId: 'complaint-1', status: 'resolved' }),
      response
    )

    assert.equal(response.statusCode, 403)
    assert.equal(fixture.transactionCount, 0)
  })

  it('updates status, remarks, and history using the verified admin UID', async () => {
    const { handler, fixture } = createTestHandler()
    const response = createResponse()

    await handler(
      request({
        complaintId: 'complaint-1',
        status: 'resolved',
        resolutionRemarks: 'The lighting has been repaired.',
      }),
      response
    )

    assert.equal(response.statusCode, 200)
    assert.equal(response.body.complaintId, 'complaint-1')
    assert.equal(response.body.status, 'resolved')
    assert.equal(response.body.changed, true)
    assert.match(response.body.updatedAt, /^\d{4}-\d{2}-\d{2}T.*Z$/)
    assert.equal(
      response.body.resolutionRemarks,
      'The lighting has been repaired.'
    )
    assert.equal(fixture.complaint.status, 'resolved')
    assert.equal(
      fixture.complaint.resolutionRemarks,
      'The lighting has been repaired.'
    )
    assert.equal(fixture.history.length, 1)
    assert.deepEqual(fixture.history[0], {
      fromStatus: 'open',
      toStatus: 'resolved',
      changedAt: { serverTimestamp: true },
      changedByUid: 'verified-admin-uid',
      resolutionRemarks: 'The lighting has been repaired.',
    })
  })

  it('rejects an invalid requested status without starting a transaction', async () => {
    const { handler, fixture } = createTestHandler()
    const response = createResponse()

    await handler(
      request({ complaintId: 'complaint-1', status: 'closed' }),
      response
    )

    assert.equal(response.statusCode, 400)
    assert.equal(fixture.transactionCount, 0)
  })

  it('rejects malformed or oversized resolution remarks', async () => {
    const { handler, fixture } = createTestHandler()

    for (const resolutionRemarks of [
      42,
      'x'.repeat(2001),
    ]) {
      const response = createResponse()
      await handler(
        request({
          complaintId: 'complaint-1',
          status: 'resolved',
          resolutionRemarks,
        }),
        response
      )
      assert.equal(response.statusCode, 400)
    }

    assert.equal(fixture.transactionCount, 0)
  })

  it('does not accept resolution remarks for a non-resolved status', async () => {
    const { handler, fixture } = createTestHandler()
    const response = createResponse()

    await handler(
      request({
        complaintId: 'complaint-1',
        status: 'in_progress',
        resolutionRemarks: 'This is not a resolution.',
      }),
      response
    )

    assert.equal(response.statusCode, 400)
    assert.equal(fixture.transactionCount, 0)
  })

  it('returns not found when the complaint does not exist', async () => {
    const { handler, fixture } = createTestHandler({
      initialComplaint: null,
    })
    const response = createResponse()

    await handler(
      request({ complaintId: 'complaint-1', status: 'resolved' }),
      response
    )

    assert.equal(response.statusCode, 404)
    assert.equal(response.body.error, new ComplaintNotFoundError().message)
    assert.equal(fixture.history.length, 0)
  })

  it('rejects unsupported existing complaint statuses without changing data', async () => {
    const { handler, fixture } = createTestHandler({
      initialComplaint: { status: 'archived' },
    })
    const response = createResponse()

    await handler(
      request({ complaintId: 'complaint-1', status: 'resolved' }),
      response
    )

    assert.equal(response.statusCode, 409)
    assert.equal(response.body.error, new InvalidComplaintStatusError().message)
    assert.equal(fixture.complaint.status, 'archived')
    assert.equal(fixture.history.length, 0)
  })

  it('does not invent an open status history entry for a complaint without status', async () => {
    const { handler, fixture } = createTestHandler({
      initialComplaint: { resolutionRemarks: null },
    })
    const response = createResponse()

    await handler(
      request({ complaintId: 'complaint-1', status: 'resolved' }),
      response
    )

    assert.equal(response.statusCode, 409)
    assert.equal(fixture.complaint.status, undefined)
    assert.equal(fixture.history.length, 0)
  })

  it('does not partially update the complaint or history when the transaction fails', async () => {
    const { handler, fixture, loggedErrors } = createTestHandler({
      failCommit: true,
    })
    const response = createResponse()

    await handler(
      request({ complaintId: 'complaint-1', status: 'in_progress' }),
      response
    )

    assert.equal(response.statusCode, 500)
    assert.equal(fixture.complaint.status, 'open')
    assert.equal(fixture.history.length, 0)
    assert.deepEqual(loggedErrors, ['Error'])
  })

  it('makes a repeated identical request idempotent', async () => {
    const { handler, fixture } = createTestHandler()
    const body = {
      complaintId: 'complaint-1',
      status: 'resolved',
      resolutionRemarks: 'Fixed.',
    }
    const firstResponse = createResponse()
    const duplicateResponse = createResponse()

    await handler(request(body), firstResponse)
    await handler(request(body), duplicateResponse)

    assert.equal(firstResponse.body.changed, true)
    assert.equal(duplicateResponse.statusCode, 200)
    assert.equal(duplicateResponse.body.changed, false)
    assert.equal(fixture.history.length, 1)
  })

  it('does not create history when the requested status is already current', async () => {
    const { handler, fixture } = createTestHandler({
      initialComplaint: { status: 'in_progress' },
    })
    const response = createResponse()

    await handler(
      request({ complaintId: 'complaint-1', status: 'in_progress' }),
      response
    )

    assert.equal(response.statusCode, 200)
    assert.equal(response.body.changed, false)
    assert.equal(fixture.history.length, 0)
  })

  it('preserves the existing ability to transition among valid statuses', async () => {
    const { handler, fixture } = createTestHandler({
      initialComplaint: { status: 'resolved' },
    })
    const response = createResponse()

    await handler(
      request({ complaintId: 'complaint-1', status: 'open' }),
      response
    )

    assert.equal(response.statusCode, 200)
    assert.equal(fixture.history[0].fromStatus, 'resolved')
    assert.equal(fixture.history[0].toStatus, 'open')
  })

  it('allows only POST requests', async () => {
    const { handler } = createTestHandler()
    const response = createResponse()

    await handler({ method: 'GET', headers: {} }, response)

    assert.equal(response.statusCode, 405)
  })

  it('surfaces unexpected failures without exposing their details', async () => {
    const response = createResponse()
    const handler = createComplaintStatusUpdateHandler({
      authorizeAdmin: async () => ({ uid: 'verified-admin' }),
      updateStatus: async () => {
        throw new Error('private database details')
      },
      logError: () => {},
    })

    await handler(
      request({ complaintId: 'complaint-1', status: 'resolved' }),
      response
    )

    assert.equal(response.statusCode, 500)
    assert.equal(
      response.body.error,
      'Unable to update the complaint right now. Please try again.'
    )
    assert.doesNotMatch(JSON.stringify(response.body), /private database details/)
  })

  it('distinguishes infrastructure failures during token verification', async () => {
    const authError = new Error('identity service unavailable')
    const handler = createComplaintStatusUpdateHandler({
      authorizeAdmin: async () => {
        throw authError
      },
      logError: () => {},
    })
    const response = createResponse()

    await handler(
      request({ complaintId: 'complaint-1', status: 'resolved' }),
      response
    )

    assert.equal(response.statusCode, 500)
    assert.equal(response.body.error, 'Unable to update the complaint right now. Please try again.')
    assert.equal(authError.message, 'identity service unavailable')
  })

  it('returns 401 for malformed Bearer authorization headers', async () => {
    const { handler } = createTestHandler()
    const response = createResponse()

    await handler(
      request({ complaintId: 'complaint-1', status: 'resolved' }, 'Basic token'),
      response
    )

    assert.equal(response.statusCode, 401)
  })
})
