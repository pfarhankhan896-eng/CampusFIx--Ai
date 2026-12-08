import { createContext } from 'react'

export const AuthContext = createContext({
  user: null,
  loading: false,
  isAdmin: false,
  adminLoading: false,
  isConfigured: false,
  refreshAuthUser: () => {},
})
