import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { apiFetch, clearToken, getToken, setToken } from '../api/client'

const AuthContext = createContext(null)

/** Holds the logged-in user and the login / register / logout actions. */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(() => Boolean(getToken()))

  // Restore the session from a stored token on first load.
  useEffect(() => {
    if (!getToken()) return undefined
    let cancelled = false
    apiFetch('/api/auth/me')
      .then((me) => {
        if (!cancelled) setUser(me)
      })
      .catch(() => clearToken())
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const login = useCallback(async (email, password) => {
    const { access_token: token } = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: { email, password },
    })
    setToken(token)
    setUser(await apiFetch('/api/auth/me'))
  }, [])

  const register = useCallback(
    async (name, email, password) => {
      await apiFetch('/api/auth/register', {
        method: 'POST',
        body: { name, email, password },
      })
      await login(email, password)
    },
    [login],
  )

  const logout = useCallback(() => {
    clearToken()
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({ user, loading, login, register, logout, isAdmin: user?.role === 'admin' }),
    [user, loading, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
