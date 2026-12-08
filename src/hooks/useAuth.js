import { useContext } from 'react'
import { AuthContext } from '../context/authContextObject'

/**
 * Custom hook to access the shared Firebase Authentication state.
 * Must be used inside <AuthProvider>.
 */
export function useAuth() {
  return useContext(AuthContext)
}
