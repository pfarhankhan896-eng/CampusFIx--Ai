import { cert, getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'

let firebaseAdminApp

function getServiceAccountCredentials() {
  const projectId = process.env.FIREBASE_PROJECT_ID?.trim()
  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON

  if (!projectId || !serviceAccountJson) {
    throw new Error(
      'FIREBASE_PROJECT_ID and FIREBASE_SERVICE_ACCOUNT_JSON must be configured.'
    )
  }

  let serviceAccount
  try {
    serviceAccount = JSON.parse(serviceAccountJson)
  } catch {
    throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON must contain valid JSON.')
  }

  if (
    !serviceAccount ||
    typeof serviceAccount !== 'object' ||
    Array.isArray(serviceAccount) ||
    typeof serviceAccount.project_id !== 'string' ||
    !serviceAccount.project_id.trim() ||
    typeof serviceAccount.client_email !== 'string' ||
    !serviceAccount.client_email.trim() ||
    typeof serviceAccount.private_key !== 'string' ||
    !serviceAccount.private_key.trim()
  ) {
    throw new Error(
      'FIREBASE_SERVICE_ACCOUNT_JSON is missing required service account fields.'
    )
  }

  if (serviceAccount.project_id !== projectId) {
    throw new Error(
      'FIREBASE_PROJECT_ID must match the service account project_id.'
    )
  }

  return { projectId, serviceAccount }
}

export function getFirebaseAdminApp() {
  if (firebaseAdminApp) return firebaseAdminApp

  const existingApp = getApps().find((app) => app.name === '[DEFAULT]')
  if (existingApp) {
    firebaseAdminApp = existingApp
    return firebaseAdminApp
  }

  const { projectId, serviceAccount } = getServiceAccountCredentials()
  firebaseAdminApp = initializeApp({
    credential: cert(serviceAccount),
    projectId,
  })

  return firebaseAdminApp
}

export function getFirebaseAdminAuth() {
  return getAuth(getFirebaseAdminApp())
}

export function getFirebaseAdminFirestore() {
  return getFirestore(getFirebaseAdminApp())
}
