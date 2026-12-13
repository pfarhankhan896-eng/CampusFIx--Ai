import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  AdminAuthorizationError,
  requireAdmin,
} from './adminAuthorization.js'

const verifiedPrincipal = {
  uid: 'verified-admin-uid',
  email: 'admin@example.test',
  claims: { admin: true },
}

describe('admin authorization', () => {
  it('accepts a verified admin custom claim', async () => {
    const principal = await requireAdmin('Bearer token', {
      verifyToken: async () => verifiedPrincipal,
      getAdminRecord: async () => null,
    })

    assert.equal(principal, verifiedPrincipal)
  })

  it('accepts a trusted admin document when the custom claim is absent', async () => {
    const principal = {
      ...verifiedPrincipal,
      claims: {},
    }

    assert.equal(
      await requireAdmin('Bearer token', {
        verifyToken: async () => principal,
        getAdminRecord: async () => ({}),
      }),
      principal
    )
  })

  it('rejects an inactive admin document even when the token has an admin claim', async () => {
    await assert.rejects(
      requireAdmin('Bearer token', {
        verifyToken: async () => verifiedPrincipal,
        getAdminRecord: async () => ({ active: false }),
      }),
      AdminAuthorizationError
    )
  })

  it('rejects an inactive status in verified token claims', async () => {
    await assert.rejects(
      requireAdmin('Bearer token', {
        verifyToken: async () => ({
          ...verifiedPrincipal,
          claims: { admin: true, active: false },
        }),
        getAdminRecord: async () => null,
      }),
      AdminAuthorizationError
    )
  })

  it('rejects a user without a verified claim or admin document', async () => {
    await assert.rejects(
      requireAdmin('Bearer token', {
        verifyToken: async () => ({ ...verifiedPrincipal, claims: {} }),
        getAdminRecord: async () => undefined,
      }),
      AdminAuthorizationError
    )
  })

  it('looks up the admin document using only the verified UID', async () => {
    let lookedUpUid
    const principal = { ...verifiedPrincipal, uid: 'token-derived-uid' }

    await requireAdmin('Bearer token', {
      verifyToken: async () => principal,
      getAdminRecord: async (uid) => {
        lookedUpUid = uid
        return { active: true }
      },
    })

    assert.equal(lookedUpUid, 'token-derived-uid')
  })
})
