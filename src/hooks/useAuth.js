import { onAuthStateChanged } from 'firebase/auth'
import { useEffect, useState } from 'react'
import { auth, isFirebaseConfigured } from '../services/firebase'

/**
 * Custom hook that subscribes to Firebase Authentication state.
 * Components can call `const { user, loading, isConfigured } = useAuth()`
 * without duplicating auth listener boilerplate.
 */
export function useAuth() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(isFirebaseConfigured)

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      return undefined
    }

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser)
      setLoading(false)
    })

    return () => unsubscribe()
  }, [])

  return {
    user,
    loading,
    isConfigured: isFirebaseConfigured,
  }
}
