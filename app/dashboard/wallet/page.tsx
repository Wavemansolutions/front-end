'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

interface Transaction {
  id: string
  date: string
  description: string
  amount: number
  type: 'credit' | 'debit'
  status: string
}

export default function WalletPage() {
  const supabase = createClient()

  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const loadHistory = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession()

        if (!session?.user) return

        const { data: txns } = await supabase
          .from('wallet_transactions')
          .select('*')
          .eq('user_id', session.user.id)
          .order('created_at', { ascending: false })

        if (txns) {
          setTransactions(
            txns.map((t: any) => ({
              id: t.id,
              date: new Date(t.created_at).toLocaleString(),
              description: t.description || 'Transaction',
              amount: Number(t.amount || 0),
              type: t.type,
              status: t.status || 'completed',
            }))
          )
        }
      } catch (error) {
        console.log('[history] error loading transactions:', error)
      } finally {
        setIsLoading(false)
      }
    }

    loadHistory()
  }, [supabase])

  return (
    <div className="p-4 sm:p-6 md:p-8">
      <div className="mb-6 sm:mb-8">
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mb-2">History</h1>
        <p className="text-xs sm:text-sm text-slate-400">
          View only your wallet transaction history
        </p>
      </div>

      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white">Transaction History</CardTitle>
          <CardDescription className="text-slate-400">
            All wallet credits and debits
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-slate-400">Loading history...</div>
          ) : transactions.length > 0 ? (
            <div className="space-y-3">
              {transactions.map((txn) => (
                <div
                  key={txn.id}
                  className="rounded-xl border border-slate-700 bg-slate-900/50 p-4 flex items-start justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm sm:text-base text-white break-words">{txn.description}</p>
                    <p className="text-xs sm:text-sm text-slate-400 mt-1">{txn.date}</p>
                    <p className="text-xs text-slate-500 mt-1 capitalize">Status: {txn.status}</p>
                  </div>

                  <div className="text-right shrink-0">
                    <p className={`text-sm sm:text-base font-semibold ${txn.type === 'credit' ? 'text-emerald-400' : 'text-red-400'}`}>
                      {txn.type === 'credit' ? '+' : '-'}₦{Math.abs(txn.amount).toLocaleString()}
                    </p>
                    <p className="text-xs text-slate-400 capitalize">{txn.type}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-400">No transactions found.</p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}