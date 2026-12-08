import { onAuthStateChanged } from 'firebase/auth'
import { useCallback, useEffect, useState } from 'react'
import { checkIsAdmin } from '../services/authService'
import { auth, isFirebaseConfigured } from '../services/firebase'
import { AuthContext } from './authContextObject'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(isFirebaseConfigured)
  const [isAdmin, setIsAdmin] = useState(false)
  const [adminLoading, setAdminLoading] = useState(false)
  const [, setProfileRevision] = useState(0)

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      return undefined
    }

    let isMounted = true

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!isMounted) return
      setUser(currentUser)
      setLoading(false)

      if (!currentUser) {
        setIsAdmin(false)
        setAdminLoading(false)
        return
      }

      setAdminLoading(true)
      const adminStatus = await checkIsAdmin(currentUser)
      if (!isMounted) return
      setIsAdmin(adminStatus)
      setAdminLoading(false)
    })

    return () => {
      isMounted = false
      unsubscribe()
    }
  }, [])

  const refreshAuthUser = useCallback(() => {
    if (auth?.currentUser) {
      setUser(auth.currentUser)
      setProfileRevision((prev) => prev + 1)
    }
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAdmin,
        adminLoading,
        isConfigured: isFirebaseConfigured,
        refreshAuthUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
