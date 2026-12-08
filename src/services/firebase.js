import { getApp, getApps, initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'
import { getStorage } from 'firebase/storage'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

/**
 * True when real Firebase environment variables have been provided in .env.local (or .env).
 * Prevents Firebase SDK from throwing auth/invalid-api-key before setup.
 */
const requiredFirebaseKeys = [
  firebaseConfig.apiKey,
  firebaseConfig.authDomain,
  firebaseConfig.projectId,
  firebaseConfig.appId,
]

export const isFirebaseConfigured = requiredFirebaseKeys.every((value) => {
  const normalized = String(value || '').trim().toLowerCase()
  return Boolean(normalized) && !normalized.startsWith('your_')
})

let app = null
let auth = null
let db = null
let storage = null

if (isFirebaseConfigured) {
  app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig)
  auth = getAuth(app)
  db = getFirestore(app)
  storage = getStorage(app)
} else if (import.meta.env.DEV) {
  console.info(
    '[CampusFix AI] Firebase is not configured yet. Copy .env.example to .env.local and add your Firebase web app config when ready.'
  )
}

export { app, auth, db, storage }
