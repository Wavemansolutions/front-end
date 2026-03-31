'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

interface DashboardData {
  walletBalance: number
  activeVoIP: number
  smsBalance: { used: number; total: number }
  recentTransactions: Array<{
    id: string
    description: string
    amount: number
    type: 'credit' | 'debit'
    date: string
  }>
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const supabase = (await import('@/lib/supabase/client')).createClient()
        const { data: { session } } = await supabase.auth.getSession()
        if (!session?.user) return

        const userId = session.user.id

        // Fetch wallet balance directly from Supabase
        const { data: walletData } = await supabase
          .from('wallets')
          .select('balance')
          .eq('user_id', userId)
          .single()

        // Fetch recent transactions directly from Supabase
        const { data: transactionsData } = await supabase
          .from('wallet_transactions')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(5)

        setData({
          walletBalance: walletData?.balance || 0,
          activeVoIP: 2,
          smsBalance: { used: 150, total: 500 },
          recentTransactions: (transactionsData || []).map((t: any) => ({
            id: t.id,
            description: t.description || 'Transaction',
            amount: Math.abs(parseFloat(t.amount)),
            type: t.type,
            date: new Date(t.created_at).toLocaleDateString(),
          })),
        })
      } catch (error) {
        console.log('[v0] Dashboard fetch error:', error)
        // Set default data if fetch fails
        setData({
          walletBalance: 0,
          activeVoIP: 2,
          smsBalance: { used: 0, total: 500 },
          recentTransactions: [],
        })
      } finally {
        setIsLoading(false)
      }
    }

    fetchDashboardData()
  }, [])

  if (isLoading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="w-12 h-12 rounded-full border-4 border-slate-700 border-t-blue-500 animate-spin mx-auto mb-4"></div>
          <p className="text-slate-400">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  const smsPercentage = data?.smsBalance ? (data.smsBalance.used / data.smsBalance.total) * 100 : 0

  return (
    <div className="p-4 sm:p-6 md:p-8">
      {/* Page Header */}
      <div className="mb-6 sm:mb-8">
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mb-2">Dashboard</h1>
        <p className="text-sm sm:text-base text-slate-400">Welcome to your enterprise telecom management platform</p>
      </div>

      {/* Summary Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-6 mb-6 sm:mb-8">
        {/* Wallet Balance Card */}
        <Card className="bg-slate-800 border-slate-700 hover:border-blue-500/50 transition-all">
          <CardHeader className="pb-2 sm:pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xs sm:text-sm font-medium text-slate-300">Wallet Balance</CardTitle>
              <span className="text-xl sm:text-2xl">💰</span>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <p className="text-xl sm:text-2xl md:text-3xl font-bold text-white break-words">₦{data?.walletBalance.toFixed(2) || '0.00'}</p>
              <p className="text-xs text-slate-400">Available credit</p>
              <Button size="sm" className="w-full mt-2 sm:mt-3 bg-blue-600 hover:bg-blue-700 text-xs sm:text-sm">
                Add Funds
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Active VoIP Card */}
        <Card className="bg-slate-800 border-slate-700 hover:border-cyan-500/50 transition-all">
          <CardHeader className="pb-2 sm:pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-slate-300">Active VoIP Lines</CardTitle>
              <span className="text-2xl">📞</span>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <p className="text-3xl font-bold text-white">{data?.activeVoIP || 0}</p>
              <p className="text-xs text-slate-400">Of 5 lines</p>
              <Button size="sm" asChild variant="outline" className="w-full mt-3 border-slate-600 text-slate-300 hover:bg-slate-700">
                <Link href="/dashboard/voip">Manage</Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* SMS Balance Card */}
        <Card className="bg-slate-800 border-slate-700 hover:border-purple-500/50 transition-all">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-slate-300">SMS Balance</CardTitle>
              <span className="text-2xl">📱</span>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <p className="text-3xl font-bold text-white">{data?.smsBalance.used || 0}/{data?.smsBalance.total || 0}</p>
              <div className="w-full bg-slate-700 rounded-full h-2">
                <div
                  className="bg-gradient-to-r from-orange-500 to-red-500 h-2 rounded-full transition-all"
                  style={{ width: `${Math.min(smsPercentage, 100)}%` }}
                ></div>
              </div>
              <p className="text-xs text-slate-400">{smsPercentage.toFixed(1)}% used</p>
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions Card */}
        <Card className="bg-slate-800 border-slate-700 hover:border-emerald-500/50 transition-all">
          <CardHeader className="pb-2 sm:pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xs sm:text-sm font-medium text-slate-300">Active VoIP Lines</CardTitle>
              <span className="text-xl sm:text-2xl">📞</span>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <p className="text-xl sm:text-2xl md:text-3xl font-bold text-white">{data?.activeVoIP || 0}</p>
              <p className="text-xs text-slate-400">Of 5 lines</p>
              <Button size="sm" asChild variant="outline" className="w-full mt-2 sm:mt-3 border-slate-600 text-slate-300 hover:bg-slate-700 text-xs">
                <Link href="/dashboard/voip">Manage</Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* SMS Balance Card */}
        <Card className="bg-slate-800 border-slate-700 hover:border-purple-500/50 transition-all">
          <CardHeader className="pb-2 sm:pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xs sm:text-sm font-medium text-slate-300">SMS Balance</CardTitle>
              <span className="text-xl sm:text-2xl">📱</span>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <p className="text-lg sm:text-xl md:text-2xl font-bold text-white break-words">{data?.smsBalance.used || 0}/{data?.smsBalance.total || 0}</p>
              <div className="w-full bg-slate-700 rounded-full h-2">
                <div
                  className="bg-gradient-to-r from-orange-500 to-red-500 h-2 rounded-full transition-all"
                  style={{ width: `${Math.min(smsPercentage, 100)}%` }}
                ></div>
              </div>
              <p className="text-xs text-slate-400">{smsPercentage.toFixed(1)}% used</p>
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions Card */}
        <Card className="bg-slate-800 border-slate-700 hover:border-emerald-500/50 transition-all">
          <CardHeader className="pb-2 sm:pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xs sm:text-sm font-medium text-slate-300">Quick Actions</CardTitle>
              <span className="text-xl sm:text-2xl">⚡</span>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Button size="sm" variant="outline" className="w-full border-slate-600 text-slate-300 hover:bg-slate-700 text-xs">
                View Transactions
              </Button>
              <Button size="sm" variant="outline" className="w-full border-slate-600 text-slate-300 hover:bg-slate-700 text-xs">
                API Documentation
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Transactions */}
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-lg sm:text-xl text-white">Recent Transactions</CardTitle>
              <CardDescription className="text-xs sm:text-sm text-slate-400">Your last 5 transactions</CardDescription>
            </div>
            <Button asChild variant="outline" className="border-slate-600 text-slate-300 hover:bg-slate-700 text-xs sm:text-sm w-full sm:w-auto">
              <Link href="/dashboard/transactions">View All</Link>
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 sm:space-y-3">
            {data?.recentTransactions && data.recentTransactions.length > 0 ? (
              data.recentTransactions.map((transaction) => (
                <div
                  key={transaction.id}
                  className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 sm:p-4 rounded-lg bg-slate-700/50 border border-slate-600 hover:border-slate-500 transition-colors gap-2"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-medium text-sm sm:text-base truncate">{transaction.description}</p>
                    <p className="text-xs text-slate-400">{new Date(transaction.date).toLocaleDateString()}</p>
                  </div>
                  <div
                    className={`text-base sm:text-lg font-bold flex-shrink-0 ${
                      transaction.type === 'credit' ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {transaction.type === 'credit' ? '+' : '-'}${Math.abs(transaction.amount).toFixed(2)}
                  </div>
                </div>
              ))
            ) : (
              <p className="text-slate-400 text-center py-8 text-sm">No transactions yet</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Help Section */}
      <div className="mt-6 sm:mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
        <Card className="bg-gradient-to-br from-blue-900/20 to-blue-800/10 border-blue-700/30">
          <CardHeader>
            <CardTitle className="text-white text-sm sm:text-base">Getting Started</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs sm:text-sm text-slate-300 mb-3 sm:mb-4">Learn how to set up your first extension and manage your account.</p>
            <Button size="sm" variant="outline" className="border-blue-600 text-blue-400 hover:bg-blue-600/20 text-xs w-full sm:w-auto">
              Read Guide
            </Button>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-cyan-900/20 to-cyan-800/10 border-cyan-700/30">
          <CardHeader>
            <CardTitle className="text-white text-sm sm:text-base">API Documentation</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-300 mb-4">Integrate telecom services into your applications with our API.</p>
            <Button size="sm" asChild variant="outline" className="border-cyan-600 text-cyan-400 hover:bg-cyan-600/20">
              <Link href="/dashboard/api-access">View API Docs</Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-900/20 to-purple-800/10 border-purple-700/30">
          <CardHeader>
            <CardTitle className="text-white text-base">Support</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-300 mb-4">Need help? Contact our support team available 24/7.</p>
            <Button size="sm" variant="outline" className="border-purple-600 text-purple-400 hover:bg-purple-600/20">
              Contact Support
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
