'use client'

import { useEffect, useMemo, useState } from 'react'
import ServiceBackButton from '@/components/dashboard/service-back-button'
import { createClient } from '@/lib/supabase/client'

type HistoryItem = {
  id: string
  amount: number
  type?: string
  status?: string
  description?: string
  reference?: string
  provider?: string
  created_at?: string
  transaction_id?: string | null
  invoice_number?: string | null
  receipt_number?: string | null
  transaction_date?: string | null
  service?: string | null
  service_type?: string | null
  service_provider?: string | null
  recipient?: string | null
  token?: string | null
  units?: string | null
}

function formatAmount(value: number, type?: string) {
  const amount = Number(value || 0)
  const sign = String(type || '').toLowerCase() === 'credit' ? '+' : '-'
  return `${sign}₦${amount.toLocaleString()}`
}

function formatDate(value?: string | null) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString()
}

export default function HistoryPage() {
  const supabase = useMemo(() => createClient(), [])
  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || ''

  const [transactions, setTransactions] = useState<HistoryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')

  useEffect(() => {
    const loadHistory = async () => {
      try {
        setLoading(true)
        setMessage('')

        const {
          data: { session },
          error,
        } = await supabase.auth.getSession()

        if (error || !session?.access_token) {
          throw new Error('Your session has expired. Please log in again.')
        }

        const res = await fetch(`${backendUrl}/api/wallet/transactions?limit=100`, {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
          cache: 'no-store',
        })

        const data = await res.json()

        if (!res.ok) {
          throw new Error(data.error || 'Failed to load transaction history')
        }

        setTransactions(Array.isArray(data.transactions) ? data.transactions : [])
      } catch (error: any) {
        setMessage(error.message || 'Failed to load transaction history')
      } finally {
        setLoading(false)
      }
    }

    void loadHistory()
  }, [backendUrl, supabase])

  return (
    <div className="space-y-6 p-4 sm:p-6 md:p-8">
      <ServiceBackButton />

      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">Transaction History</h1>
        <p className="mt-1 text-slate-400">
          View all wallet debits, credits, and service purchases.
        </p>
      </div>

      {loading ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-6 text-sm text-slate-300">
          Loading transaction history...
        </div>
      ) : message ? (
        <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-6 text-sm text-red-300">
          {message}
        </div>
      ) : transactions.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-6 text-sm text-slate-300">
          No transactions found.
        </div>
      ) : (
        <div className="space-y-4">
          {transactions.map((tx) => (
            <div
              key={tx.id}
              className="rounded-xl border border-slate-800 bg-slate-900 p-4 text-white"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-base font-semibold">
                    {tx.service || tx.service_type || tx.description || 'Transaction'}
                  </p>
                  <p className="mt-1 text-sm text-slate-400">
                    {tx.service_provider || tx.provider || '—'}
                  </p>
                </div>

                <div className="text-left sm:text-right">
                  <p
                    className={`text-base font-semibold ${
                      String(tx.type || '').toLowerCase() === 'credit'
                        ? 'text-emerald-400'
                        : 'text-red-400'
                    }`}
                  >
                    {formatAmount(tx.amount, tx.type)}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">{formatDate(tx.transaction_date || tx.created_at)}</p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 text-sm text-slate-300 sm:grid-cols-2">
                <div>
                  <span className="text-slate-500">Status:</span> {tx.status || '—'}
                </div>
                <div>
                  <span className="text-slate-500">Reference:</span> {tx.reference || '—'}
                </div>
                <div>
                  <span className="text-slate-500">Recipient:</span> {tx.recipient || '—'}
                </div>
                <div>
                  <span className="text-slate-500">Units:</span> {tx.units || '—'}
                </div>
                <div>
                  <span className="text-slate-500">Token:</span> {tx.token || '—'}
                </div>
                <div>
                  <span className="text-slate-500">Receipt:</span> {tx.receipt_number || '—'}
                </div>
              </div>

              {tx.description ? (
                <div className="mt-3 rounded-lg border border-slate-800 bg-slate-950 p-3 text-sm text-slate-300">
                  {tx.description}
                </div>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}