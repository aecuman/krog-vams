import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react'

export type UserRole = 'SystemAdmin' | 'SchoolAdmin' | 'Guard' | 'Teacher'

export interface User {
  id: string
  name: string
  email: string
  phone?: string
  role: UserRole
  schoolId?: string
  twoFactorEnabled: boolean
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

// Mock user data - in production this would come from backend
const mockUsers: Record<string, { name: string; role: UserRole; phone: string; twoFactorEnabled: boolean }> = {
  'superadmin@krogvams.com': { name: 'KROG VAMS Superadmin', role: 'SystemAdmin', phone: '0000000000', twoFactorEnabled: true },
  'admin@demo.school': { name: 'Demo School Admin', role: 'SchoolAdmin', phone: '0700000001', twoFactorEnabled: true },
  'guard@demo.school': { name: 'Main Gate Guard', role: 'Guard', phone: '0700000002', twoFactorEnabled: false },
  'teacher@demo.school': { name: 'Class Teacher', role: 'Teacher', phone: '0700000003', twoFactorEnabled: false },
}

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
          const userData = localStorage.getItem('userData')
          if (userData) {
            setUser(JSON.parse(userData))
          }
        }
      } catch (err) {
        console.error('Auth check failed:', err)
      } finally {
        setIsLoading(false)
      }
    }

    checkAuth()
  }, [])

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
          throw new Error('Login failed')
        }

        const data = await response.json()
        
        if (!data.requiresMfa) {
          // Direct login without MFA
          localStorage.setItem('authToken', data.accessToken)
          const mockUser = mockUsers[email.toLowerCase()]
          if (mockUser) {
            const userData: User = {
              id: data.userId,
              email,
              name: mockUser.name,
              role: mockUser.role,
              phone: mockUser.phone,
              twoFactorEnabled: mockUser.twoFactorEnabled,
            }
            localStorage.setItem('userData', JSON.stringify(userData))
            setUser(userData)
          }
          return { requiresMfa: false, sessionId: '' }
        }

        // Store email for MFA verification
        sessionStorage.setItem('loginEmail', email)
        return { requiresMfa: true, sessionId: data.sessionId }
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
          throw new Error('MFA verification failed')
        }

        const data = await response.json()
        localStorage.setItem('authToken', data.accessToken)
        
        // Get email from session or use a placeholder
        const email = sessionStorage.getItem('loginEmail') || ''
        const mockUser = mockUsers[email.toLowerCase()]
        if (mockUser) {
          const userData: User = {
            id: data.userId,
            email,
            name: mockUser.name,
            role: mockUser.role,
            phone: mockUser.phone,
            twoFactorEnabled: mockUser.twoFactorEnabled,
          }
          localStorage.setItem('userData', JSON.stringify(userData))
          setUser(userData)
        }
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
            Authorization: `******
          },
        }).catch(() => {
          // Ignore logout errors
        })
      }
    } finally {
      localStorage.removeItem('authToken')
      localStorage.removeItem('userData')
      sessionStorage.removeItem('loginEmail')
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
