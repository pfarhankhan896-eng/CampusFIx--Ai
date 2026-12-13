import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { auth, db, isFirebaseConfigured } from './firebase'

const AUTH_ERROR_MESSAGES = {
  'auth/email-already-in-use':
    'An account with this email already exists. Try logging in instead.',
  'auth/invalid-email': 'Please enter a valid email address.',
  'auth/weak-password': 'Password must be at least 6 characters long.',
  'auth/invalid-credential': 'Invalid email or password. Please try again.',
  'auth/user-not-found': 'No student account found with this email.',
  'auth/wrong-password': 'Incorrect password. Please try again.',
  'auth/user-disabled':
    'This account has been disabled. Contact campus support.',
  'auth/too-many-requests':
    'Too many failed attempts. Please wait a moment and try again.',
  'auth/network-request-failed':
    'Network error. Check your internet connection and try again.',
  'auth/operation-not-allowed':
    'Email/Password sign-in is not enabled in Firebase Console yet.',
}

export function getAuthErrorMessage(error) {
  if (!error) return 'Authentication failed. Please try again.'
  if (error.code && AUTH_ERROR_MESSAGES[error.code]) {
    return AUTH_ERROR_MESSAGES[error.code]
  }
  return error.message || 'Authentication failed. Please try again.'
}

function assertAuthReady() {
  if (!isFirebaseConfigured || !auth) {
    throw new Error(
      'Firebase is not configured. Check your VITE_FIREBASE_* values in .env.local and restart the dev server.'
    )
  }
}

/**
 * Register a new student account with Email & Password and set displayName.
 * Uses browserLocalPersistence so sessions survive page refreshes.
 */
export async function registerStudent({ fullName, email, password }) {
  assertAuthReady()

  await setPersistence(auth, browserLocalPersistence)
  const credential = await createUserWithEmailAndPassword(
    auth,
    email.trim(),
    password
  )

  const cleanedName = fullName.trim()
  if (cleanedName) {
    await updateProfile(credential.user, { displayName: cleanedName })
  }

  return credential.user
}

/**
 * Sign in an existing student with Email & Password.
 * Uses browserLocalPersistence so sessions survive page refreshes.
 */
export async function loginStudent({ email, password }) {
  assertAuthReady()

  await setPersistence(auth, browserLocalPersistence)
  const credential = await signInWithEmailAndPassword(
    auth,
    email.trim(),
    password
  )
  return credential.user
}

/**
 * Sign out the currently authenticated user.
 */
export async function logoutStudent() {
  assertAuthReady()
  await signOut(auth)
}

/**
 * Verify admin authorization via trusted Firebase signals only. An inactive
 * token claim or admin record always overrides either authorization source.
 * Fails closed (`false`) if unauthenticated or if the check errors.
 */
export async function checkIsAdmin(user) {
  if (!isFirebaseConfigured || !user?.uid) {
    return false
  }

  let claims = {}
  try {
    const tokenResult = await user.getIdTokenResult()
    claims = tokenResult?.claims || {}
  } catch {
    // Continue to the Firestore allowlist check.
  }

  if (claims.active === false) return false
  if (!db) return claims.admin === true

  try {
    const adminDoc = await getDoc(doc(db, 'admins', user.uid))
    const adminRecord = adminDoc.exists() ? adminDoc.data() : null
    if (adminRecord?.active === false) return false
    return claims.admin === true || adminRecord !== null
  } catch {
    return false
  }
}
