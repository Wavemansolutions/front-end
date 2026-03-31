'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

interface User {
  id: string
  name: string
  email: string
  companyName?: string
  phone?: string
}

interface AuthContextType {
  user: User | null
  isAuthenticated: boolean
  loading: boolean
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [loading, setLoading] = useState(true)

  const router = useRouter()
  const supabase = createClient()

  // =========================================
  // INIT AUTH STATE (ON PAGE LOAD)
  // =========================================
  useEffect(() => {
    const initAuth = async () => {
      try {
        // check both storage types
        const token =
          localStorage.getItem('telecom_token') ||
          sessionStorage.getItem('telecom_token')

        const storedUser =
          localStorage.getItem('telecom_user') ||
          sessionStorage.getItem('telecom_user')

        if (!token || !storedUser) {
          setUser(null)
          setIsAuthenticated(false)
          setLoading(false)
          return
        }

        // validate token with Supabase
        const { data, error } = await supabase.auth.getUser(token)

        if (error || !data?.user) {
          console.log('[AUTH] Invalid session, clearing storage')

          localStorage.removeItem('telecom_token')
          localStorage.removeItem('telecom_user')
          sessionStorage.removeItem('telecom_token')
          sessionStorage.removeItem('telecom_user')

          setUser(null)
          setIsAuthenticated(false)
          setLoading(false)
          return
        }

        // parse stored user
        const parsedUser = JSON.parse(storedUser)

        setUser(parsedUser)
        setIsAuthenticated(true)
      } catch (err) {
        console.error('[AUTH INIT ERROR]', err)
        setUser(null)
        setIsAuthenticated(false)
      } finally {
        setLoading(false)
      }
    }

    initAuth()
  }, [])

  // =========================================
  // LOGOUT
  // =========================================
  const logout = async () => {
    try {
      await supabase.auth.signOut()

      // clear both storage types
      localStorage.removeItem('telecom_token')
      localStorage.removeItem('telecom_user')
      sessionStorage.removeItem('telecom_token')
      sessionStorage.removeItem('telecom_user')

      setUser(null)
      setIsAuthenticated(false)

      router.push('/landing')
    } catch (error) {
      console.log('[AUTH] Logout error:', error)
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        loading,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

// =========================================
// HOOK
// =========================================
export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }

  return context
}