import { getFirebaseAdminFirestore } from './firebaseAdmin.js'
import { verifyFirebaseIdToken } from './firebaseAuth.js'

export class AdminAuthorizationError extends Error {
  constructor() {
    super('Admin authorization is required.')
    this.name = 'AdminAuthorizationError'
    this.statusCode = 403
  }
}

async function loadAdminRecord(uid) {
  const snapshot = await getFirebaseAdminFirestore()
    .collection('admins')
    .doc(uid)
    .get()

  return snapshot.exists ? snapshot.data() : null
}

function hasAdminAccess(claims, adminRecord) {
  if (claims?.active === false || adminRecord?.active === false) return false
  const hasAdminRecord = adminRecord !== null && adminRecord !== undefined
  return claims?.admin === true || hasAdminRecord
}

export async function requireAdmin(
  authorizationHeader,
  { verifyToken = verifyFirebaseIdToken, getAdminRecord = loadAdminRecord } = {}
) {
  const principal = await verifyToken(authorizationHeader)
  const adminRecord = await getAdminRecord(principal.uid)

  if (!hasAdminAccess(principal.claims, adminRecord)) {
    throw new AdminAuthorizationError()
  }

  return principal
}
