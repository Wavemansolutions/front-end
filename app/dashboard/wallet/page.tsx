'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

interface RawTransaction {
  id: string
  created_at?: string
  description?: string
  amount?: number | string
  type?: 'credit' | 'debit'
  status?: string
  reference?: string
  external_reference?: string
  transaction_id?: string
  provider_transaction_id?: string
  provider?: string
  transaction_type?: string
  [key: string]: any
}

interface Transaction {
  id: string
  date: string
  description: string
  amount: number
  type: 'credit' | 'debit'
  status: string
  reference: string
  transactionId: string
  providerTransactionId: string
  provider: string
  service: string
  raw: RawTransaction
}

function formatAmount(value: number) {
  return `₦${Math.abs(Number(value || 0)).toLocaleString()}`
}

function formatDate(value?: string | null) {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleString()
}

function firstNonEmpty(values: unknown[]) {
  for (const value of values) {
    if (value === null || value === undefined) continue
    const str = String(value).trim()
    if (str) return str
  }
  return ''
}

function normalizeText(value: string) {
  return value
    .replace(/[_-]/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase())
}

function extractTransactionId(tx: RawTransaction) {
  return firstNonEmpty([
    tx.transaction_id,
    tx.reference,
    tx.external_reference,
    tx.id,
  ])
}

function extractProviderTransactionId(tx: RawTransaction) {
  return firstNonEmpty([
    tx.provider_transaction_id,
  ])
}

function DetailItem({
  label,
  value,
  onCopy,
  full = false,
}: {
  label: string
  value?: string
  onCopy?: (value: string, label: string) => void
  full?: boolean
}) {
  if (!value) return null

  return (
    <div className={`rounded-xl border border-slate-700 bg-slate-900/60 p-4 ${full ? 'sm:col-span-2' : ''}`}>
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <p className="break-all text-sm font-medium text-white">{value}</p>
        {onCopy ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onCopy(value, label)}
            className="border-slate-600 bg-slate-800 text-white hover:bg-slate-700"
          >
            Copy
          </Button>
        ) : null}
      </div>
    </div>
  )
}

export default function WalletPage() {
  const supabase = createClient()

  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [copyMessage, setCopyMessage] = useState('')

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
            txns.map((t: RawTransaction) => ({
              id: String(t.id),
              date: formatDate(t.created_at),
              description: t.description || 'Transaction',
              amount: Number(t.amount || 0),
              type: (t.type || 'debit') as 'credit' | 'debit',
              status: String(t.status || 'completed'),
              reference: firstNonEmpty([t.reference, t.external_reference, t.id]),
              transactionId: extractTransactionId(t),
              providerTransactionId: extractProviderTransactionId(t),
              provider: String(t.provider || ''),
              service: normalizeText(String(t.transaction_type || t.provider || 'wallet')),
              raw: t,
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

  useEffect(() => {
    if (!selectedTransaction) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [selectedTransaction])

  const handleCopy = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopyMessage(`${label} copied`)
      setTimeout(() => setCopyMessage(''), 2000)
    } catch {
      setCopyMessage(`Failed to copy ${label}`)
      setTimeout(() => setCopyMessage(''), 2000)
    }
  }

  const selectedRaw = selectedTransaction?.raw || null

  return (
    <div className="p-4 sm:p-6 md:p-8">
      <div className="mb-6 sm:mb-8">
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mb-2">History</h1>
        <p className="text-xs sm:text-sm text-slate-400">
          View only your wallet transaction history
        </p>
      </div>

      {copyMessage ? (
        <div className="mb-4 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          {copyMessage}
        </div>
      ) : null}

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
                  className="rounded-xl border border-slate-700 bg-slate-900/50 p-4"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="flex items-start gap-4 min-w-0 flex-1">
                      <div className="shrink-0">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedTransaction(txn)}
                          className="border-slate-600 bg-slate-800 text-white hover:bg-slate-700"
                        >
                          View Details
                        </Button>
                      </div>

                      <div className="min-w-0">
                        <p className="text-sm sm:text-base text-white break-words">{txn.description}</p>
                        <div className="mt-2 space-y-1 text-xs sm:text-sm text-slate-400">
                          <p>{txn.date}</p>
                          <p className="capitalize">Status: {txn.status}</p>
                          <p className="break-all">Service: {txn.service}</p>
                          <p className="break-all">Transaction ID: {txn.transactionId}</p>
                          {txn.providerTransactionId ? (
                            <p className="break-all">Provider Transaction ID: {txn.providerTransactionId}</p>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    <div className="text-left lg:text-right shrink-0">
                      <p
                        className={`text-sm sm:text-base font-semibold ${
                          txn.type === 'credit' ? 'text-emerald-400' : 'text-red-400'
                        }`}
                      >
                        {txn.type === 'credit' ? '+' : '-'}
                        {formatAmount(txn.amount)}
                      </p>
                      <p className="text-xs text-slate-400 capitalize">{txn.type}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-400">No transactions found.</p>
          )}
        </CardContent>
      </Card>

      {selectedTransaction ? (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm"
          onClick={() => setSelectedTransaction(null)}
        >
          <div
            className="absolute inset-x-0 bottom-0 top-[4%] flex flex-col rounded-t-3xl border border-slate-700 bg-slate-950 text-white shadow-2xl sm:inset-6 sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-4 sm:px-6">
              <div className="min-w-0">
                <h2 className="truncate text-lg font-bold sm:text-xl">Transaction Details</h2>
                <p className="text-sm text-slate-400">{selectedTransaction.date}</p>
              </div>

              <Button
                type="button"
                variant="outline"
                onClick={() => setSelectedTransaction(null)}
                className="border-slate-600 bg-slate-800 text-white hover:bg-slate-700"
              >
                Close
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <DetailItem label="Description" value={selectedTransaction.description} full />
                <DetailItem label="Amount" value={formatAmount(selectedTransaction.amount)} />
                <DetailItem label="Type" value={selectedTransaction.type} />
                <DetailItem label="Status" value={selectedTransaction.status} />
                <DetailItem label="Service" value={selectedTransaction.service} />
                <DetailItem label="Date" value={selectedTransaction.date} />
                <DetailItem
                  label="Transaction ID"
                  value={selectedTransaction.transactionId}
                  onCopy={handleCopy}
                  full
                />
                {selectedTransaction.providerTransactionId ? (
                  <DetailItem
                    label="Provider Transaction ID"
                    value={selectedTransaction.providerTransactionId}
                    onCopy={handleCopy}
                    full
                  />
                ) : null}
                <DetailItem
                  label="Reference"
                  value={firstNonEmpty([
                    selectedRaw?.reference,
                    selectedRaw?.external_reference,
                  ])}
                  onCopy={handleCopy}
                  full
                />
                <DetailItem
                  label="Provider"
                  value={selectedTransaction.provider}
                  onCopy={handleCopy}
                />
              </div>
            </div>

            <div className="border-t border-slate-800 px-4 py-4 sm:px-6">
              <div className="flex flex-wrap gap-3">
                <Button
                  type="button"
                  onClick={() => handleCopy(selectedTransaction.transactionId, 'Transaction ID')}
                  className="bg-blue-600 text-white hover:bg-blue-700"
                >
                  Copy Transaction ID
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSelectedTransaction(null)}
                  className="border-slate-600 bg-slate-800 text-white hover:bg-slate-700"
                >
                  Close
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}