import { getFirebaseAdminAuth } from './firebaseAdmin.js'

const INVALID_TOKEN_ERROR_CODES = new Set([
  'auth/argument-error',
  'auth/id-token-expired',
  'auth/id-token-revoked',
  'auth/invalid-argument',
  'auth/invalid-id-token',
])

export class AuthenticationError extends Error {
  constructor(message = 'Authentication required.') {
    super(message)
    this.name = 'AuthenticationError'
    this.statusCode = 401
  }
}

export function parseBearerToken(authorizationHeader) {
  if (typeof authorizationHeader !== 'string') {
    throw new AuthenticationError()
  }

  const match = /^Bearer[ \t]+([^\s]+)$/i.exec(authorizationHeader.trim())
  if (!match) {
    throw new AuthenticationError('A valid Bearer token is required.')
  }

  return match[1]
}

export async function verifyFirebaseIdToken(authorizationHeader, authClient) {
  const token = parseBearerToken(authorizationHeader)
  const auth = authClient ?? getFirebaseAdminAuth()

  let decodedToken
  try {
    decodedToken = await auth.verifyIdToken(token, true)
  } catch (error) {
    if (INVALID_TOKEN_ERROR_CODES.has(error?.code)) {
      throw new AuthenticationError('The Firebase ID token is invalid or expired.')
    }
    throw error
  }

  if (typeof decodedToken?.uid !== 'string' || !decodedToken.uid) {
    throw new AuthenticationError('The Firebase ID token is invalid.')
  }

  return {
    uid: decodedToken.uid,
    email: typeof decodedToken.email === 'string' ? decodedToken.email : null,
    claims: decodedToken,
  }
}
