'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

interface Transaction {
  id: string
  date: string
  description: string
  amount: number
  type: 'credit' | 'debit'
  status: 'completed' | 'pending'
}

export default function WalletPage() {
  const [balance, setBalance] = useState(0)
  const [isLoadingPayment, setIsLoadingPayment] = useState(false)
  const [showAddFundsForm, setShowAddFundsForm] = useState(false)
  const [amount, setAmount] = useState('')
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const supabase = createClient()

  useEffect(() => {
    const loadWalletData = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        if (!session?.user) return

        // Get wallet balance
        const { data: wallet } = await supabase
          .from('wallets')
          .select('balance')
          .eq('user_id', session.user.id)
          .single()

        if (wallet) {
          setBalance(parseFloat(wallet.balance))
        }

        // Get transactions
        const { data: txns } = await supabase
          .from('wallet_transactions')
          .select('*')
          .eq('user_id', session.user.id)
          .order('created_at', { ascending: false })
          .limit(10)

        if (txns) {
          const formatted = txns.map((t: any) => ({
            id: t.id,
            date: new Date(t.created_at).toLocaleString(),
            description: t.description,
            amount: parseFloat(t.amount),
            type: t.type,
            status: t.status,
          }))
          setTransactions(formatted)
        }
      } catch (error) {
        console.log('[v0] Error loading wallet:', error)
      } finally {
        setIsLoading(false)
      }
    }

    loadWalletData()
  }, [supabase])

  const handleInitializePayment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isLoadingPayment) return

    const paymentAmount = parseFloat(amount)
    if (isNaN(paymentAmount) || paymentAmount <= 0) {
      setError('Please enter a valid amount')
      return
    }

    setIsLoadingPayment(true)
    setError(null)
    try {
      const { data: { session } } = await supabase.auth.getSession()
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

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to initialize payment')
      }

      // Redirect to Paystack checkout
      if (data.data?.authorization_url) {
        window.location.href = data.data.authorization_url
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to initialize payment'
      console.log('[v0] Payment initialization error:', errorMsg)
      setError(errorMsg)
    } finally {
      setIsLoadingPayment(false)
    }
  }

  if (isLoading) {
    return (
      <div className="p-8 flex items-center justify-center">
        <div className="text-slate-400">Loading wallet...</div>
      </div>
    )
  }

  return (
    <div className="p-4 sm:p-6 md:p-8">
      {/* Page Header */}
      <div className="mb-6 sm:mb-8">
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mb-2">Wallet</h1>
        <p className="text-xs sm:text-sm text-slate-400">Manage your account balance and fund your wallet</p>
      </div>

      {/* Balance Card */}
      <Card className="bg-gradient-to-br from-blue-900/40 to-cyan-900/40 border-blue-700/50 mb-6 sm:mb-8">
        <CardHeader>
          <CardTitle className="text-xs sm:text-sm text-slate-300">Available Balance</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div className="min-w-0">
              <p className="text-3xl sm:text-4xl md:text-5xl font-bold text-white mb-2 break-words">₦{balance.toFixed(2)}</p>
              <p className="text-xs sm:text-sm text-slate-300">Ready to use</p>
            </div>
            <Button
              onClick={() => setShowAddFundsForm(!showAddFundsForm)}
              className="bg-emerald-600 hover:bg-emerald-700 h-10 sm:h-12 text-xs sm:text-sm w-full sm:w-auto flex-shrink-0"
            >
              {showAddFundsForm ? 'Cancel' : '+ Add Funds'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Add Funds Form */}
      {showAddFundsForm && (
        <Card className="bg-gradient-to-br from-emerald-900/40 to-teal-900/40 border-emerald-700/50 mb-6 sm:mb-8">
          <CardHeader>
            <CardTitle className="text-white">Add Funds</CardTitle>
            <CardDescription className="text-slate-300">Use Paystack to fund your wallet instantly</CardDescription>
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
                  className="bg-slate-700 border-slate-600 text-white placeholder-slate-400"
                  disabled={isLoadingPayment}
                />
              </div>

              {error && (
                <div className="p-3 bg-red-500/20 border border-red-500/50 rounded text-red-400 text-sm">
                  {error}
                </div>
              )}

              <Button
                type="submit"
                disabled={isLoadingPayment || !amount}
                className="w-full bg-emerald-600 hover:bg-emerald-700"
              >
                {isLoadingPayment ? 'Processing...' : 'Pay with Paystack'}
              </Button>

              <p className="text-xs text-slate-400 text-center">
                You will be redirected to Paystack to complete your payment securely
              </p>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Transaction History */}
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-lg sm:text-xl text-white">Transaction History</CardTitle>
          <CardDescription className="text-xs sm:text-sm text-slate-400">All your wallet transactions</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 sm:space-y-3">
            {transactions.length > 0 ? (
              transactions.map((transaction) => (
                <div
                  key={transaction.id}
                  className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 sm:p-4 rounded-lg bg-slate-700/50 border border-slate-600 hover:border-slate-500 transition-all gap-3"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-medium text-sm sm:text-base truncate">{transaction.description}</p>
                    <div className="flex gap-2 sm:gap-3 mt-1 text-xs flex-wrap">
                      <span className="text-slate-400">{transaction.date}</span>
                      <span
                        className={`px-2 py-0.5 rounded ${
                          transaction.status === 'completed'
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : 'bg-orange-500/20 text-orange-400'
                        }`}
                      >
                        {transaction.status === 'completed' ? 'Completed' : 'Pending'}
                      </span>
                    </div>
                  </div>
                  <div
                    className={`text-base sm:text-lg font-bold flex-shrink-0 ${
                      transaction.type === 'credit' ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {transaction.type === 'credit' ? '+' : '-'}₦{transaction.amount.toFixed(2)}
                  </div>
                </div>
              ))
            ) : (
              <p className="text-slate-400 text-center py-8">No transactions yet</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
