'use client'

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export interface User {
  id: string
  name: string
  email: string
  companyName: string
  phone: string
}

interface AuthContextType {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (userData: Partial<User> & { password: string }) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

function mapProfileToUser(authUser: any, profile: any): User {
  return {
    id: authUser.id,
    email: authUser.email || '',
    name: profile?.full_name || '',
    companyName: profile?.company_name || '',
    phone: profile?.phone || '',
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const router = useRouter()

  const supabase = useMemo(() => createClient(), [])

  useEffect(() => {
    let mounted = true

    const initializeAuth = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession()

        if (!mounted) return

        if (session?.user) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .single()

          const mappedUser = mapProfileToUser(session.user, profile)
          setUser(mappedUser)
          localStorage.setItem('telecom_token', session.access_token)
          localStorage.setItem('telecom_user', JSON.stringify(mappedUser))
          setIsAuthenticated(true)
        } else {
          setUser(null)
          localStorage.removeItem('telecom_token')
          localStorage.removeItem('telecom_user')
          setIsAuthenticated(false)
        }
      } catch (error) {
        console.error('Auth initialization error:', error)
      } finally {
        if (mounted) {
          setIsLoading(false)
        }
      }
    }

    initializeAuth()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      try {
        if (session?.user) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .single()

          const mappedUser = mapProfileToUser(session.user, profile)
          setUser(mappedUser)
          localStorage.setItem('telecom_token', session.access_token)
          localStorage.setItem('telecom_user', JSON.stringify(mappedUser))
          setIsAuthenticated(true)
        } else {
          setUser(null)
          localStorage.removeItem('telecom_token')
          localStorage.removeItem('telecom_user')
          setIsAuthenticated(false)
        }
      } catch (error) {
        console.error('Auth state change error:', error)
      } finally {
        if (mounted) {
          setIsLoading(false)
        }
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [supabase])

  const login = async (email: string, password: string) => {
    try {
      setIsLoading(true)

      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (error) throw error

      if (data.session?.user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', data.session.user.id)
          .single()

        const mappedUser = mapProfileToUser(data.session.user, profile)
        setUser(mappedUser)
        localStorage.setItem('telecom_token', data.session.access_token)
        localStorage.setItem('telecom_user', JSON.stringify(mappedUser))
        setIsAuthenticated(true)
        router.push('/dashboard')
      }
    } catch (error) {
      console.error('Login error:', error)
      throw error
    } finally {
      setIsLoading(false)
    }
  }

  const register = async (userData: Partial<User> & { password: string }) => {
    try {
      setIsLoading(true)

      const { data, error } = await supabase.auth.signUp({
        email: userData.email!,
        password: userData.password,
      })

      if (error) throw error

      if (data.user) {
        const { error: profileError } = await supabase.from('profiles').insert([
          {
            id: data.user.id,
            email: data.user.email,
            full_name: userData.name || '',
            company_name: userData.companyName || '',
            phone: userData.phone || '',
          },
        ])

        if (profileError) throw profileError

        const mappedUser: User = {
          id: data.user.id,
          email: data.user.email || '',
          name: userData.name || '',
          companyName: userData.companyName || '',
          phone: userData.phone || '',
        }

        setUser(mappedUser)
        localStorage.setItem('telecom_user', JSON.stringify(mappedUser))

        router.push('/auth/sign-up-success')
      }
    } catch (error) {
      console.error('Register error:', error)
      throw error
    } finally {
      setIsLoading(false)
    }
  }

  const logout = async () => {
    try {
      await supabase.auth.signOut()
      setUser(null)
      localStorage.removeItem('telecom_token')
      localStorage.removeItem('telecom_user')
      setIsAuthenticated(false)
      router.push('/')
    } catch (error) {
      console.error('Logout error:', error)
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        isLoading,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }

  return context
}