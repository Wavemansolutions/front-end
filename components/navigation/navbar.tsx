'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'

type AdminRole = 'super_admin' | 'admin' | 'staff' | 'moderator'

async function checkAdminAccess(supabase: ReturnType<typeof createClient>, userId: string) {
  const { data: adminUser } = await supabase
    .from('admin_users')
    .select('role, is_active')
    .eq('user_id', userId)
    .maybeSingle()

  if (adminUser && adminUser.is_active) {
    return {
      isAdmin: true,
      role: adminUser.role as AdminRole,
    }
  }

  const { data: adminRole } = await supabase
    .from('admin_roles')
    .select('role')
    .eq('user_id', userId)
    .maybeSingle()

  if (adminRole?.role) {
    return {
      isAdmin: true,
      role: adminRole.role as AdminRole,
    }
  }

  return {
    isAdmin: false,
    role: null as AdminRole | null,
  }
}

export function Navbar() {
  const [user, setUser] = useState<any>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isOpen, setIsOpen] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    const getUser = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession()

        if (session?.user) {
          setUser(session.user)

          const access = await checkAdminAccess(supabase, session.user.id)
          setIsAdmin(access.isAdmin)
        } else {
          setUser(null)
          setIsAdmin(false)
        }
      } catch (error) {
        console.log('Error fetching user:', error)
      } finally {
        setIsLoading(false)
      }
    }

    getUser()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        setUser(session.user)

        const access = await checkAdminAccess(supabase, session.user.id)
        setIsAdmin(access.isAdmin)
      } else {
        setUser(null)
        setIsAdmin(false)
      }
    })

    return () => {
      subscription?.unsubscribe()
    }
  }, [supabase])

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut()
      setUser(null)
      setIsAdmin(false)
      router.push('/auth/login')
    } catch (error) {
      console.log('Logout error:', error)
    }
  }

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-slate-900 border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">TC</span>
            </div>
            <span className="text-white font-bold hidden sm:inline">Telecom</span>
          </Link>

          {user && (
            <div className="hidden md:flex gap-6">
              <Link href="/dashboard" className="text-slate-300 hover:text-white text-sm">
                Dashboard
              </Link>
              <Link href="/dashboard/wallet" className="text-slate-300 hover:text-white text-sm">
                Wallet
              </Link>
              <Link href="/dashboard/sms" className="text-slate-300 hover:text-white text-sm">
                SMS
              </Link>
              {isAdmin && (
                <Link href="/admin" className="text-amber-400 hover:text-amber-300 text-sm font-semibold">
                  Admin
                </Link>
              )}
            </div>
          )}

          <div className="flex items-center gap-4">
            {isLoading ? (
              <div className="w-8 h-8 bg-slate-700 rounded-full animate-pulse" />
            ) : user ? (
              <div className="relative">
                <button
                  onClick={() => setIsOpen(!isOpen)}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-slate-800 transition-colors"
                >
                  <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-blue-800 rounded-full flex items-center justify-center text-white text-xs font-bold">
                    {user.email?.charAt(0).toUpperCase()}
                  </div>
                  <span className="text-slate-300 text-sm hidden sm:inline truncate max-w-[150px]">
                    {user.email}
                  </span>
                </button>

                {isOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-slate-800 border border-slate-700 rounded-lg shadow-lg py-2">
                    {isAdmin && (
                      <>
                        <Link
                          href="/admin"
                          className="block px-4 py-2 text-sm text-amber-400 hover:bg-slate-700 font-semibold"
                          onClick={() => setIsOpen(false)}
                        >
                          Admin Dashboard
                        </Link>
                        <div className="border-t border-slate-700" />
                      </>
                    )}

                    <Link
                      href="/profile"
                      className="block px-4 py-2 text-sm text-slate-300 hover:bg-slate-700 hover:text-white"
                      onClick={() => setIsOpen(false)}
                    >
                      Profile
                    </Link>

                    <button
                      onClick={() => {
                        handleLogout()
                        setIsOpen(false)
                      }}
                      className="w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-slate-700"
                    >
                      Logout
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Button
                onClick={() => router.push('/auth/login')}
                className="bg-blue-600 hover:bg-blue-700 text-xs sm:text-sm"
              >
                Login
              </Button>
            )}
          </div>
        </div>
      </div>
    </nav>
  )
}