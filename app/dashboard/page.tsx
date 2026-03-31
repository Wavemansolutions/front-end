'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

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
  const supabase = createClient()

  const [data, setData] = useState<DashboardData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [showAddFundsForm, setShowAddFundsForm] = useState(false)
  const [amount, setAmount] = useState('')
  const [isLoadingPayment, setIsLoadingPayment] = useState(false)
  const [paymentError, setPaymentError] = useState<string | null>(null)

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession()

        if (!session?.user) return

        const userId = session.user.id

        const { data: walletData } = await supabase
          .from('wallets')
          .select('balance')
          .eq('user_id', userId)
          .single()

        const { data: transactionsData } = await supabase
          .from('wallet_transactions')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(6)

        setData({
          walletBalance: Number(walletData?.balance || 0),
          activeVoIP: 2,
          smsBalance: { used: 150, total: 500 },
          recentTransactions: (transactionsData || []).map((t: any) => ({
            id: t.id,
            description: t.description || 'Transaction',
            amount: Math.abs(Number(t.amount || 0)),
            type: t.type,
            date: new Date(t.created_at).toLocaleDateString(),
          })),
        })
      } catch (error) {
        console.log('[dashboard] fetch error:', error)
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
  }, [supabase])

  const handleInitializePayment = async (e?: React.FormEvent) => {
    e?.preventDefault()

    const paymentAmount = parseFloat(amount)
    if (Number.isNaN(paymentAmount) || paymentAmount <= 0) {
      setPaymentError('Please enter a valid amount')
      return
    }

    setIsLoadingPayment(true)
    setPaymentError(null)

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (!session?.user) {
        throw new Error('Not authenticated')
      }

      const response = await fetch(`/api/paystack/initialize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: session.user.id,
          customerEmail: session.user.email,
          amount: paymentAmount,
          customerName: session.user.email?.split('@')[0] || 'User',
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Failed to initialize payment')
      }

      if (result.data?.authorization_url) {
        window.location.href = result.data.authorization_url
      } else {
        throw new Error('Payment link not returned')
      }
    } catch (err: any) {
      setPaymentError(err.message || 'Failed to initialize payment')
    } finally {
      setIsLoadingPayment(false)
    }
  }

  if (isLoading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 rounded-full border-4 border-slate-700 border-t-blue-500 animate-spin mx-auto mb-4" />
          <p className="text-slate-400">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  const smsPercentage = data?.smsBalance ? (data.smsBalance.used / data.smsBalance.total) * 100 : 0

  const serviceLinks = [
    { icon: '💳', label: 'Topup', href: '/dashboard/topup' },
    { icon: '🎁', label: 'Giftcard', href: '/dashboard/giftcard' },
    { icon: '📞', label: 'VoIP', href: '/dashboard/voip' },
    { icon: '📱', label: 'SMS', href: '/dashboard/sms' },
    { icon: '🎫', label: 'eSIM', href: '/dashboard/esim' },
    { icon: '📲', label: 'Numbers', href: '/dashboard/virtual-numbers' },
    { icon: '✈️', label: 'Flights', href: '/dashboard/flights' },
    { icon: '🏠', label: 'Airbnb', href: '/dashboard/airbnb' },
    { icon: '⚙️', label: 'Settings', href: '/dashboard/settings' },
  ]

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mb-2">Dashboard</h1>
        <p className="text-sm sm:text-base text-slate-400">
          Welcome to your enterprise telecom management platform
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card className="bg-slate-800 border-slate-700">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm text-slate-300">Wallet Balance</CardTitle>
              <span className="text-2xl">💰</span>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-2xl md:text-3xl font-bold text-white">₦{data?.walletBalance.toFixed(2) || '0.00'}</p>
            <p className="text-xs text-slate-400 mt-1">Available credit</p>
            <Button
              size="sm"
              onClick={() => setShowAddFundsForm((prev) => !prev)}
              className="w-full mt-3 bg-blue-600 hover:bg-blue-700"
            >
              {showAddFundsForm ? 'Close' : 'Add Funds'}
            </Button>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-slate-700">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm text-slate-300">Active VoIP</CardTitle>
              <span className="text-2xl">📞</span>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-2xl md:text-3xl font-bold text-white">{data?.activeVoIP || 0}</p>
            <p className="text-xs text-slate-400 mt-1">Of 5 lines</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-slate-700">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm text-slate-300">SMS Balance</CardTitle>
              <span className="text-2xl">📱</span>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-2xl md:text-3xl font-bold text-white">
              {data?.smsBalance.used || 0}/{data?.smsBalance.total || 0}
            </p>
            <div className="w-full bg-slate-700 rounded-full h-2 mt-2">
              <div
                className="bg-gradient-to-r from-orange-500 to-red-500 h-2 rounded-full"
                style={{ width: `${Math.min(smsPercentage, 100)}%` }}
              />
            </div>
            <p className="text-xs text-slate-400 mt-1">{smsPercentage.toFixed(1)}% used</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-slate-700">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm text-slate-300">History</CardTitle>
              <span className="text-2xl">📜</span>
            </div>
          </CardHeader>
          <CardContent>
            <Button asChild size="sm" className="w-full bg-emerald-600 hover:bg-emerald-700">
              <Link href="/dashboard/wallet">View History</Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      {showAddFundsForm && (
        <Card className="bg-gradient-to-br from-emerald-900/40 to-teal-900/40 border-emerald-700/50">
          <CardHeader>
            <CardTitle className="text-white">Add Funds</CardTitle>
            <CardDescription className="text-slate-300">
              Fund your wallet instantly
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleInitializePayment} className="space-y-4">
              <div>
                <label className="block text-sm text-slate-300 mb-2">Amount (₦)</label>
                <Input
                  type="number"
                  min="100"
                  step="100"
                  placeholder="Enter amount"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="bg-slate-700 border-slate-600 text-white"
                />
              </div>

              {paymentError ? (
                <div className="rounded-md bg-red-500/10 border border-red-500/30 px-3 py-2 text-sm text-red-300">
                  {paymentError}
                </div>
              ) : null}

              <Button
                type="submit"
                disabled={isLoadingPayment}
                className="w-full bg-emerald-600 hover:bg-emerald-700"
              >
                {isLoadingPayment ? 'Redirecting...' : 'Continue to Payment'}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <div>
        <h2 className="text-lg sm:text-xl font-semibold text-white mb-4">Services</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {serviceLinks.map((service) => (
            <Link
              key={service.href}
              href={service.href}
              className="rounded-2xl border border-slate-700 bg-slate-800 hover:bg-slate-700 transition-all p-4 flex items-center gap-4"
            >
              <div className="text-3xl">{service.icon}</div>
              <div>
                <div className="text-sm sm:text-base text-slate-100 font-semibold">{service.label}</div>
                <div className="text-xs text-slate-400">Open service</div>
              </div>
            </Link>
          ))}
        </div>
      </div>

      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white">Recent Transactions</CardTitle>
          <CardDescription className="text-slate-400">
            Your latest wallet activity
          </CardDescription>
        </CardHeader>
        <CardContent>
          {data?.recentTransactions?.length ? (
            <div className="space-y-3">
              {data.recentTransactions.map((txn) => (
                <div
                  key={txn.id}
                  className="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-900/50 p-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm text-white truncate">{txn.description}</p>
                    <p className="text-xs text-slate-400">{txn.date}</p>
                  </div>
                  <p className={`text-sm font-semibold ${txn.type === 'credit' ? 'text-emerald-400' : 'text-red-400'}`}>
                    {txn.type === 'credit' ? '+' : '-'}₦{txn.amount.toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-400 text-sm">No recent transactions yet.</p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}