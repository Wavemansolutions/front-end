'use client'

import { getMfaStatus } from '@/lib/supabase/mfa'
import { DashboardSidebar } from '@/components/dashboard/sidebar'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const supabase = createClient()
  const [isRedirecting, setIsRedirecting] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let active=true
    const checkAuth=async()=>{
      setIsLoading(true)
      try {
        const {data:{user},error}=await supabase.auth.getUser()
        if(error || !user || !(await getMfaStatus(supabase)).allowed) throw new Error('Authentication required')
        if(active){setIsRedirecting(false);setIsLoading(false)}
      } catch { if(active){setIsRedirecting(true);router.replace('/login')} }
    }
    checkAuth()
    window.addEventListener('pageshow',checkAuth)
    window.addEventListener('popstate',checkAuth)
    window.addEventListener('focus',checkAuth)
    return ()=>{active=false;window.removeEventListener('pageshow',checkAuth);window.removeEventListener('popstate',checkAuth);window.removeEventListener('focus',checkAuth)}
  },[supabase,router])

  if (isLoading) {
    return (
      <div className="flex h-screen bg-slate-900 items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 rounded-full border-4 border-slate-700 border-t-blue-500 animate-spin mx-auto mb-4" />
          <p className="text-slate-400">Loading...</p>
        </div>
      </div>
    )
  }

  if (isRedirecting) {
    return null
  }

  return (
    <div className="flex min-h-screen bg-slate-900">
      <DashboardSidebar />
      <main className="flex-1 lg:ml-64 overflow-auto pt-16 lg:pt-0">
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
          {children}
        </div>
      </main>
    </div>
  )
}