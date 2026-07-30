'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'

type AdminRole = 'super_admin' | 'admin' | 'moderator'

export function DashboardSidebar() {
  const [isExpanded, setIsExpanded] = useState(true)
  const [isMobileOpen, setIsMobileOpen] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [adminRole, setAdminRole] = useState<AdminRole | null>(null)

  const pathname = usePathname()
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])

  useEffect(() => {
    const checkAdmin = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser()

        if (!user) {
          setIsAdmin(false)
          setAdminRole(null)
          return
        }

        const response = await fetch('/api/admin/me', {
          method: 'GET',
          credentials: 'include',
          cache: 'no-store',
        })

        if (!response.ok) {
          setIsAdmin(false)
          setAdminRole(null)
          return
        }

        const adminData = (await response.json()) as {
          isAdmin?: boolean
          role?: AdminRole | null
        }

        setIsAdmin(Boolean(adminData.isAdmin && adminData.role))
        setAdminRole(adminData.role || null)
      } catch (error) {
        console.error('Failed to check admin role:', error)
        setIsAdmin(false)
        setAdminRole(null)
      }
    }

    checkAdmin()
  }, [supabase])

  useEffect(() => {
    setIsMobileOpen(false)
  }, [pathname])

  const menuItems = useMemo(() => {
    const items = [
      { icon: '📊', label: 'Dashboard', href: '/dashboard' },
      { icon: '📜', label: 'History', href: '/dashboard/wallet' },
      { icon: '📲', label: 'Airtime', href: '/dashboard/airtime' },
      { icon: '📶', label: 'Data', href: '/dashboard/data' },
      { icon: '📺', label: 'Cable', href: '/dashboard/cable' },
      { icon: '🎬', label: 'Showmax', href: '/dashboard/showmax' },
      { icon: '💡', label: 'Electricity', href: '/dashboard/electricity' },
      { icon: '🎁', label: 'Giftcard', href: '/dashboard/giftcard' },
      { icon: '📞', label: 'VoIP', href: '/dashboard/voip' },
      { icon: '🎫', label: 'eSIM', href: '/dashboard/esim' },
      { icon: '📝', label: 'WAEC Result', href: '/dashboard/waec' },
      { icon: '🎟️', label: 'JAMB PIN', href: '/dashboard/jamb' },
      { icon: '✈️', label: 'Flights', href: '/dashboard/flights' },
      { icon: '🏠', label: 'Airbnb', href: '/dashboard/airbnb' },
      { icon: '🎟️', label: 'Event Tickets', href: '/dashboard/event-tickets' },
    ]

    if (isAdmin) {
      items.push({
        icon: '🛡️',
        label:
          adminRole === 'super_admin'
            ? 'Super Admin'
            : adminRole === 'moderator'
              ? 'Moderator'
              : 'Admin',
        href: '/admin',
      })
    }

    items.push({ icon: '⚙️', label: 'Settings', href: '/dashboard/settings' })
    return items
  }, [isAdmin, adminRole])

  const isActive = (href: string) => {
    if (href === '/dashboard' && pathname === '/dashboard') return true
    if (href === '/admin' && pathname.startsWith('/admin')) return true
    if (href !== '/dashboard' && href !== '/admin' && pathname.startsWith(href)) return true
    return false
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    localStorage.removeItem('telecom_token')
    router.push('/login')
  }

  return (
    <>
      <div className="lg:hidden fixed top-0 left-0 right-0 z-50 h-16 bg-slate-900 border-b border-slate-800 flex items-center justify-between px-4">
        <button
          onClick={() => setIsMobileOpen(true)}
          className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-slate-800 text-white"
          aria-label="Open menu"
        >
          ☰
        </button>

        <div className="flex items-center gap-2 min-w-0">
          <img src="/logo.png" alt="Minimal Topup Technologies" className="w-8 h-8 object-contain" />
          <span className="text-white font-semibold truncate">Minimal Topup Technologies</span>
        </div>

        <div className="w-10 h-10" />
      </div>

      {isMobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/60 z-40"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      <aside
        className={`fixed top-0 left-0 z-50 h-screen bg-slate-800 border-r border-slate-700 shadow-2xl transition-all duration-300
        ${isExpanded ? 'w-64' : 'w-20'}
        ${isMobileOpen ? 'translate-x-0' : '-translate-x-full'}
        lg:translate-x-0`}
      >
        <div className="h-full flex flex-col min-h-0">
          <div className="p-4 border-b border-slate-700 flex items-center justify-between shrink-0">
            {isExpanded && (
              <div className="flex items-center gap-3 min-w-0">
                <img src="/logo.png" alt="Minimal Topup Technologies" className="w-10 h-10 object-contain" />
                <div className="flex-1 min-w-0">
                  <h1 className="text-white font-bold text-sm leading-tight truncate">Minimal Topup Technologies</h1>
                  <p className="text-slate-400 text-xs truncate">
                    {isAdmin ? `Enterprise • ${adminRole}` : 'Enterprise'}
                  </p>
                </div>
              </div>
            )}

            <div className="flex items-center gap-2 ml-auto">
              <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="hidden lg:inline-flex p-2 hover:bg-slate-700 rounded-lg transition-colors text-slate-400 hover:text-slate-200"
                title={isExpanded ? 'Collapse' : 'Expand'}
              >
                {isExpanded ? '◀' : '▶'}
              </button>

              <button
                onClick={() => setIsMobileOpen(false)}
                className="lg:hidden inline-flex p-2 hover:bg-slate-700 rounded-lg transition-colors text-slate-300"
                title="Close menu"
              >
                ✕
              </button>
            </div>
          </div>

          <nav className="flex-1 min-h-0 overflow-y-auto py-6 px-3 space-y-2">
            {menuItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${
                  isActive(item.href)
                    ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg'
                    : 'text-slate-400 hover:bg-slate-700 hover:text-slate-200'
                }`}
              >
                <span className="text-xl flex-shrink-0">{item.icon}</span>
                {isExpanded && <span className="text-sm font-medium">{item.label}</span>}
              </Link>
            ))}
          </nav>

          <div className="p-4 border-t border-slate-700 shrink-0">
            <Button
              onClick={handleLogout}
              variant="outline"
              className="w-full bg-slate-700 border-slate-600 text-slate-200 hover:bg-red-600/20 hover:text-red-300 hover:border-red-600"
            >
              {isExpanded ? '🚪 Logout' : '🚪'}
            </Button>
          </div>
        </div>
      </aside>
    </>
  )
}