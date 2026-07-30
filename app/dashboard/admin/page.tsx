'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function DashboardAdminPage() {
  const router = useRouter()

  useEffect(() => {
    router.replace('/admin')
  }, [router])

  return (
    <div className="min-h-[50vh] flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-xl font-semibold text-white">Redirecting...</h1>
        <p className="text-slate-400 mt-2">
          Opening the admin panel...
        </p>
      </div>
    </div>
  )
}