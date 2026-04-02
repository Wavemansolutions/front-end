'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

const FUNDING_SERVICE_CHARGE = 20

interface DashboardData {
  walletBalance: number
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
  const [isFunding, setIsFunding] = useState(false)
  const [paymentError, setPaymentError] = useState<string | null>(null)
  const [paymentSuccess, setPaymentSuccess] = useState<string | null>(null)

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (!session?.user) return

      const token = localStorage.getItem('token') || localStorage.getItem('telecom_token')

      const balanceRes = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/wallet/balance`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      const txRes = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/wallet/transactions`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      const balanceData = await balanceRes.json()
      const transactionsData = await txRes.json()

      setData({
        walletBalance: Number(balanceData?.balance || 0),
        recentTransactions: Array.isArray(transactionsData)
          ? transactionsData.slice(0, 6).map((t: any) => ({
              id: t.id,
              description: t.description || 'Transaction',
              amount: Math.abs(Number(t.amount || 0)),
              type: t.type,
              date: new Date(t.created_at).toLocaleDateString(),
            }))
          : [],
      })
    } catch (error) {
      console.error('[dashboard] fetch error:', error)
      setData({
        walletBalance: 0,
        recentTransactions: [],
      })
    } finally {
      setIsLoading(false)
    }
  }

  const enteredAmount = useMemo(() => {
    const parsed = Number(amount)
    return Number.isFinite(parsed) ? parsed : 0
  }, [amount])

  const netWalletCredit = useMemo(() => {
    return Math.max(enteredAmount - FUNDING_SERVICE_CHARGE, 0)
  }, [enteredAmount])

  const handleAddFunds = async (e?: React.FormEvent) => {
    e?.preventDefault()
    setPaymentError(null)
    setPaymentSuccess(null)

    const parsedAmount = Number(amount)

    if (!Number.isFinite(parsedAmount) || parsedAmount <= FUNDING_SERVICE_CHARGE) {
      setPaymentError(`Minimum funding amount must be greater than ₦${FUNDING_SERVICE_CHARGE}`)
      return
    }

    try {
      setIsFunding(true)

      const token = localStorage.getItem('token') || localStorage.getItem('telecom_token')

      const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/wallet/fund`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          amount: parsedAmount,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.message || 'Failed to fund wallet')
      }

      setPaymentSuccess(
        `Payment successful. You paid ₦${parsedAmount.toFixed(2)} and your wallet was credited with ₦${result.walletCredited.toFixed(2)}.`
      )
      setAmount('')
      await fetchDashboardData()
    } catch (err: any) {
      setPaymentError(err.message || 'Failed to add funds')
    } finally {
      setIsFunding(false)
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

  const serviceLinks = [
    { icon: '📲', label: 'Airtime', href: '/dashboard/airtime' },
    { icon: '📶', label: 'Data', href: '/dashboard/data' },
    { icon: '📺', label: 'Cable', href: '/dashboard/cable' },
    { icon: '💡', label: 'Electricity', href: '/dashboard/electricity' },
    { icon: '🎁', label: 'Giftcard', href: '/dashboard/giftcard' },
    { icon: '📞', label: 'VoIP', href: '/dashboard/voip' },
    { icon: '📱', label: 'SMS', href: '/dashboard/sms' },
    { icon: '🎫', label: 'eSIM', href: '/dashboard/esim' },
    { icon: '🔢', label: 'Numbers', href: '/dashboard/virtual-numbers' },
    { icon: '✈️', label: 'Flights', href: '/dashboard/flights' },
    { icon: '🏠', label: 'Airbnb', href: '/dashboard/airbnb' },
    { icon: '🎟️', label: 'Event Tickets', href: '/dashboard/event-tickets' },
  ]

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mb-2">Dashboard</h1>
        <p className="text-sm sm:text-base text-slate-400">
          Manage your wallet and access all telecom services quickly.
        </p>
      </div>

      <div className="max-w-xl space-y-4">
        <Card className="bg-slate-800 border-slate-700">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm text-slate-300">Wallet Balance</CardTitle>
              <span className="text-2xl">💰</span>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-2xl md:text-3xl font-bold text-white">
              ₦{data?.walletBalance.toFixed(2) || '0.00'}
            </p>
            <p className="text-xs text-slate-400 mt-1">Available credit</p>

            <Button
              size="sm"
              onClick={() => setShowAddFundsForm((prev) => !prev)}
              className="w-full mt-3 bg-blue-600 hover:bg-blue-700"
            >
              {showAddFundsForm ? 'Close Add Funds' : 'Add Funds'}
            </Button>
          </CardContent>
        </Card>

        {showAddFundsForm && (
          <Card className="bg-gradient-to-br from-emerald-900/40 to-teal-900/40 border-emerald-700/50">
            <CardHeader>
              <CardTitle className="text-white">Add Funds</CardTitle>
              <CardDescription className="text-slate-300">
                Fund your wallet instantly from here.
              </CardDescription>
            </CardHeader>

            <CardContent>
              <div className="mb-4 rounded-xl border border-yellow-500/30 bg-yellow-500/10 p-3">
                <p className="text-sm font-semibold text-yellow-300">Funding Notice</p>
                <p className="mt-1 text-sm text-yellow-200/90">
                  A flat <span className="font-semibold">₦20 service charge</span> applies to every wallet funding.
                </p>
                <p className="mt-1 text-xs text-yellow-100/80">
                  Example: if you send <span className="font-semibold">₦100</span>, your wallet will receive{' '}
                  <span className="font-semibold">₦80</span>.
                </p>
              </div>

              <form onSubmit={handleAddFunds} className="space-y-4">
                <div>
                  <label className="block text-sm text-slate-300 mb-2">Amount (₦)</label>
                  <Input
                    type="number"
                    min="21"
                    step="1"
                    placeholder="Enter amount"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="bg-slate-700 border-slate-600 text-white"
                  />
                </div>

                {enteredAmount > 0 && (
                  <div className="rounded-xl border border-slate-600 bg-slate-800/70 p-3 text-sm">
                    <div className="flex items-center justify-between text-slate-300">
                      <span>Amount Paid</span>
                      <span>₦{enteredAmount.toFixed(2)}</span>
                    </div>

                    <div className="mt-2 flex items-center justify-between text-red-300">
                      <span>Service Charge</span>
                      <span>₦{FUNDING_SERVICE_CHARGE.toFixed(2)}</span>
                    </div>

                    <div className="mt-2 border-t border-slate-600 pt-2 flex items-center justify-between font-semibold text-emerald-300">
                      <span>Wallet Credit</span>
                      <span>₦{netWalletCredit.toFixed(2)}</span>
                    </div>
                  </div>
                )}

                {paymentError && (
                  <div className="rounded-md bg-red-500/10 border border-red-500/30 px-3 py-2 text-sm text-red-300">
                    {paymentError}
                  </div>
                )}

                {paymentSuccess && (
                  <div className="rounded-md bg-emerald-500/10 border border-emerald-500/30 px-3 py-2 text-sm text-emerald-300">
                    {paymentSuccess}
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={isFunding}
                  className="w-full bg-emerald-600 hover:bg-emerald-700"
                >
                  {isFunding ? 'Processing...' : 'Continue'}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}
      </div>

      <div>
        <h2 className="text-lg sm:text-xl font-semibold text-white mb-4">Services</h2>
        <div className="grid grid-cols-3 gap-3 sm:gap-4">
          {serviceLinks.map((service) => (
            <Link
              key={service.href}
              href={service.href}
              className="rounded-2xl border border-slate-700 bg-slate-800 hover:bg-slate-700 transition-all p-3 sm:p-4 flex min-h-[110px] sm:min-h-[132px] flex-col items-center justify-center text-center gap-2"
            >
              <div className="text-2xl sm:text-3xl">{service.icon}</div>
              <div className="text-xs sm:text-sm text-slate-100 font-semibold leading-tight">
                {service.label}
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

        <CardContent className="space-y-3">
          {data?.recentTransactions?.length ? (
            data.recentTransactions.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3"
              >
                <div>
                  <p className="text-sm font-medium text-white">{tx.description}</p>
                  <p className="text-xs text-slate-400">{tx.date}</p>
                </div>

                <p className={`text-sm font-semibold ${tx.type === 'credit' ? 'text-emerald-400' : 'text-red-400'}`}>
                  {tx.type === 'credit' ? '+' : '-'}₦{tx.amount.toFixed(2)}
                </p>
              </div>
            ))
          ) : (
            <p className="text-sm text-slate-400">No recent transactions yet.</p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}