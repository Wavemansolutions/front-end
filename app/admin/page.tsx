'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type AdminStats = {
  totalUsers: number
  verifiedUsers: number
  adminUsers: number
  pendingIdentityUsers: number
  totalWalletBalance: number
  completedTransactions: number
  pendingTransactions: number
  failedTransactions: number
  totalTransactionVolume: number
}

export default function AdminDashboardPage() {
  const supabase = createClient()

  const [stats, setStats] = useState<AdminStats>({
    totalUsers: 0,
    verifiedUsers: 0,
    adminUsers: 0,
    pendingIdentityUsers: 0,
    totalWalletBalance: 0,
    completedTransactions: 0,
    pendingTransactions: 0,
    failedTransactions: 0,
    totalTransactionVolume: 0,
  })
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')

  const loadStats = async () => {
    try {
      setLoading(true)
      setMessage('')

      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession()

      if (sessionError || !session?.access_token) {
        throw new Error('Your session has expired. Please log in again.')
      }

      const res = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/admin/dashboard-stats`,
        {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        }
      )

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Failed to load admin dashboard stats')
      }

      setStats(data.stats || {})
    } catch (error: any) {
      setMessage(error.message || 'Failed to load admin dashboard stats')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadStats()
  }, [])

  const cards = [
    {
      title: 'Total Users',
      value: stats.totalUsers,
      subtitle: 'All onboarded users',
    },
    {
      title: 'Verified Emails',
      value: stats.verifiedUsers,
      subtitle: 'Users with confirmed email',
    },
    {
      title: 'Admin Users',
      value: stats.adminUsers,
      subtitle: 'Admins and super admins',
    },
    {
      title: 'Pending Identity',
      value: stats.pendingIdentityUsers,
      subtitle: 'Awaiting review',
    },
    {
      title: 'Wallet Balance',
      value: `₦${Number(stats.totalWalletBalance || 0).toLocaleString()}`,
      subtitle: 'Combined user balances',
    },
    {
      title: 'Completed Transactions',
      value: stats.completedTransactions,
      subtitle: 'Successful wallet transactions',
    },
    {
      title: 'Pending Transactions',
      value: stats.pendingTransactions,
      subtitle: 'Awaiting confirmation',
    },
    {
      title: 'Failed Transactions',
      value: stats.failedTransactions,
      subtitle: 'Failed wallet transactions',
    },
    {
      title: 'Transaction Volume',
      value: `₦${Number(stats.totalTransactionVolume || 0).toLocaleString()}`,
      subtitle: 'Completed debit total',
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Admin Dashboard</h1>
          <p className="mt-2 text-muted-foreground">
            Overview of users, wallets, and transactions across the platform.
          </p>
        </div>

        <button
          onClick={() => void loadStats()}
          className="inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Refresh Dashboard
        </button>
      </div>

      {message ? (
        <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {message}
        </div>
      ) : null}

      {loading ? (
        <div className="rounded-2xl border border-border bg-card p-8 text-center text-muted-foreground">
          Loading dashboard...
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map((card) => (
            <div key={card.title} className="rounded-2xl border border-border bg-card p-5">
              <p className="text-sm text-muted-foreground">{card.title}</p>
              <p className="mt-2 text-3xl font-bold text-foreground">{card.value}</p>
              <p className="mt-2 text-xs text-muted-foreground">{card.subtitle}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}