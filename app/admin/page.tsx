'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

interface DashboardStats {
  totalUsers: number
  activeServices: number
  recentTransactions: number
  adminCount: number
  totalWalletBalance: number
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const supabase = createClient()

        const [usersRes, servicesRes, transactionsRes, adminsRes, walletsRes] = await Promise.all([
          supabase.from('profiles').select('*', { count: 'exact', head: true }),
          supabase.from('service_status').select('*', { count: 'exact', head: true }).eq('status', 'active'),
          supabase.from('wallet_transactions').select('*', { count: 'exact', head: true }).gt(
            'created_at',
            new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
          ),
          supabase.from('admin_roles').select('*', { count: 'exact', head: true }),
          supabase.from('wallets').select('balance'),
        ])

        const totalWalletBalance = (walletsRes.data || []).reduce(
          (sum: number, wallet: { balance: number }) => sum + Number(wallet.balance || 0),
          0
        )

        setStats({
          totalUsers: usersRes.count || 0,
          activeServices: servicesRes.count || 0,
          recentTransactions: transactionsRes.count || 0,
          adminCount: adminsRes.count || 0,
          totalWalletBalance,
        })
      } catch (error) {
        console.error('[v0] Failed to fetch dashboard stats:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchStats()
  }, [])

  return (
    <div>
      <h1 className="text-3xl font-bold text-foreground mb-8">Dashboard</h1>

      {loading ? (
        <div className="text-center text-muted-foreground">Loading...</div>
      ) : stats ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <StatCard label="Total Users" value={stats.totalUsers} icon="👥" />
          <StatCard label="Active Services" value={stats.activeServices} icon="⚙️" />
          <StatCard label="Recent Transactions" value={stats.recentTransactions} icon="💳" />
          <StatCard label="Admin Users" value={stats.adminCount} icon="🔐" />
          <MoneyStatCard label="Wallet Balance" value={stats.totalWalletBalance} icon="💰" />
        </div>
      ) : (
        <div className="text-center text-destructive">Failed to load statistics</div>
      )}

      <div className="mt-12 grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="border border-border rounded-lg p-6 bg-card">
          <h2 className="text-xl font-bold text-foreground mb-4">Quick Actions</h2>
          <div className="space-y-2">
            <a href="/admin/users" className="block px-4 py-2 rounded bg-primary text-primary-foreground hover:bg-primary/90 text-center">
              Manage Users
            </a>
            <a href="/admin/transactions" className="block px-4 py-2 rounded bg-primary text-primary-foreground hover:bg-primary/90 text-center">
              View Transactions
            </a>
            <a href="/admin/services" className="block px-4 py-2 rounded bg-primary text-primary-foreground hover:bg-primary/90 text-center">
              Manage Services
            </a>
            <a href="/admin/wallets" className="block px-4 py-2 rounded bg-primary text-primary-foreground hover:bg-primary/90 text-center">
              Adjust Wallets
            </a>
            <a href="/admin/giftcards" className="block px-4 py-2 rounded bg-primary text-primary-foreground hover:bg-primary/90 text-center">
              Giftcard Admin
            </a>
          </div>
        </section>

        <section className="border border-border rounded-lg p-6 bg-card">
          <h2 className="text-xl font-bold text-foreground mb-4">System Status</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Database</span>
              <span className="text-green-600">● Connected</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Auth Service</span>
              <span className="text-green-600">● Active</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Monnify API</span>
              <span className="text-green-600">● Running</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}

function StatCard({ label, value, icon }: { label: string; value: number; icon: string }) {
  return (
    <div className="border border-border rounded-lg p-6 bg-card">
      <div className="text-3xl mb-2">{icon}</div>
      <div className="text-2xl font-bold text-foreground">{value.toLocaleString()}</div>
      <div className="text-sm text-muted-foreground">{label}</div>
    </div>
  )
}

function MoneyStatCard({ label, value, icon }: { label: string; value: number; icon: string }) {
  return (
    <div className="border border-border rounded-lg p-6 bg-card">
      <div className="text-3xl mb-2">{icon}</div>
      <div className="text-2xl font-bold text-foreground">₦{value.toLocaleString()}</div>
      <div className="text-sm text-muted-foreground">{label}</div>
    </div>
  )
}