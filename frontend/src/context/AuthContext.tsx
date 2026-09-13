import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react'

export type UserRole = 'SystemAdmin' | 'SchoolAdmin' | 'Guard' | 'Teacher' | 'Admin' | 'Support' | 'Receptionist' | 'Parent'

export interface User {
  id: string
  name: string
  email: string
  phone?: string
  role: UserRole
  schoolId?: string
  twoFactorEnabled: boolean
  mfaMethod?: 'EMAIL' | 'SMS' | 'TOTP'
}

export interface AuthContextType {
  user: User | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<{ requiresMfa: boolean; sessionId: string }>
  verifyMfa: (code: string, sessionId: string) => Promise<void>
  logout: () => Promise<void>
  error: string | null
  clearError: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const API_BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5062/api'

  // Check if user is already logged in (from localStorage/token)
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const token = localStorage.getItem('authToken')
        if (token) {
          const response = await fetch(`${API_BASE}/auth/me`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          })
          if (response.ok) {
            const userData = await response.json()
            setUser(userData)
          } else {
            localStorage.removeItem('authToken')
          }
        }
      } catch (err) {
        console.error('Auth check failed:', err)
      } finally {
        setIsLoading(false)
      }
    }

    checkAuth()
  }, [API_BASE])

  const login = useCallback(
    async (email: string, password: string): Promise<{ requiresMfa: boolean; sessionId: string }> => {
      setError(null)
      try {
        const response = await fetch(`${API_BASE}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        })

        if (!response.ok) {
          const data = await response.json().catch(() => ({ message: 'Login failed' }))
          throw new Error(data.message || 'Login failed')
        }

        const data = await response.json()
        const { requiresMfa, sessionId, user: userData } = data

        if (!requiresMfa && userData) {
          localStorage.setItem('authToken', data.token)
          setUser(userData)
        }

        return { requiresMfa, sessionId }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Login failed'
        setError(message)
        throw err
      }
    },
    [API_BASE]
  )

  const verifyMfa = useCallback(
    async (code: string, sessionId: string) => {
      setError(null)
      try {
        const response = await fetch(`${API_BASE}/auth/verify-mfa`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code, sessionId }),
        })

        if (!response.ok) {
          const data = await response.json().catch(() => ({ message: 'MFA verification failed' }))
          throw new Error(data.message || 'MFA verification failed')
        }

        const data = await response.json()
        localStorage.setItem('authToken', data.token)
        setUser(data.user)
      } catch (err) {
        const message = err instanceof Error ? err.message : 'MFA verification failed'
        setError(message)
        throw err
      }
    },
    [API_BASE]
  )

  const logout = useCallback(async () => {
    try {
      const token = localStorage.getItem('authToken')
      if (token) {
        await fetch(`${API_BASE}/auth/logout`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }).catch(() => {
          // Ignore logout errors
        })
      }
    } finally {
      localStorage.removeItem('authToken')
      setUser(null)
      setError(null)
    }
  }, [API_BASE])

  const clearError = useCallback(() => {
    setError(null)
  }, [])

  const value: AuthContextType = {
    user,
    isLoading,
    isAuthenticated: !!user,
    login,
    verifyMfa,
    logout,
    error,
    clearError,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}
