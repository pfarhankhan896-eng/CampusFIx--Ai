import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  AuthenticationError,
  parseBearerToken,
  verifyFirebaseIdToken,
} from './firebaseAuth.js'

describe('Firebase Bearer token authentication', () => {
  it('accepts a single Bearer token case-insensitively', () => {
    assert.equal(parseBearerToken('  bEaReR token-value  '), 'token-value')
  })

  it('rejects missing and malformed authorization headers', () => {
    for (const header of [
      undefined,
      '',
      'Basic token-value',
      'Bearer',
      'Bearer token-value extra',
    ]) {
      assert.throws(() => parseBearerToken(header), AuthenticationError)
    }
  })

  it('returns identity only from verified token claims and checks revocation', async () => {
    const decodedToken = {
      uid: 'verified-uid',
      email: 'verified@example.test',
      admin: true,
    }
    const authClient = {
      async verifyIdToken(token, checkRevoked) {
        assert.equal(token, 'signed-token')
        assert.equal(checkRevoked, true)
        return decodedToken
      },
    }

    assert.deepEqual(
      await verifyFirebaseIdToken('Bearer signed-token', authClient),
      {
        uid: 'verified-uid',
        email: 'verified@example.test',
        claims: decodedToken,
      }
    )
  })

  it('rejects invalid and expired Firebase tokens', async () => {
    for (const code of ['auth/invalid-id-token', 'auth/id-token-expired']) {
      await assert.rejects(
        verifyFirebaseIdToken('Bearer signed-token', {
          async verifyIdToken() {
            throw Object.assign(new Error('verification failed'), { code })
          },
        }),
        AuthenticationError
      )
    }
  })

  it('does not convert Firebase infrastructure failures into authentication failures', async () => {
    const error = Object.assign(new Error('certificate service unavailable'), {
      code: 'auth/network-request-failed',
    })

    await assert.rejects(
      verifyFirebaseIdToken('Bearer signed-token', {
        async verifyIdToken() {
          throw error
        },
      }),
      (caughtError) => caughtError === error
    )
  })
})
