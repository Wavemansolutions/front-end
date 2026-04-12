'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

interface ApiTransaction {
  id: string
  created_at?: string
  transaction_date?: string
  description?: string
  amount?: number | string
  type?: 'credit' | 'debit'
  status?: string
  reference?: string
  external_reference?: string
  transaction_id?: string
  invoice_number?: string
  receipt_number?: string
  provider?: string
  service?: string
  service_type?: string
  service_provider?: string
  transaction_type?: string
  recipient?: string
  token?: string
  units?: string | number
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
  invoiceNumber: string
  provider: string
  service: string
  recipient: string
  token: string
  units: string
  raw: ApiTransaction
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

function getStoredToken() {
  if (typeof window === 'undefined') return null

  return (
    localStorage.getItem('telecom_token') ||
    sessionStorage.getItem('telecom_token') ||
    null
  )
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
    .trim()
}

function getProviderBadge(provider: string) {
  const value = String(provider || '').toLowerCase()

  if (!value) return 'WL'
  if (value.includes('mtn')) return 'MTN'
  if (value.includes('airtel')) return 'ART'
  if (value.includes('glo')) return 'GLO'
  if (value.includes('9mobile')) return '9M'
  if (value.includes('gotv')) return 'GTV'
  if (value.includes('dstv')) return 'DST'
  if (value.includes('startimes')) return 'STR'
  if (value.includes('ikedc')) return 'IK'
  if (value.includes('ekedc')) return 'EK'
  if (value.includes('aedc')) return 'ABJ'
  if (value.includes('jed')) return 'JOS'
  if (value.includes('ibedc')) return 'IB'
  if (value.includes('kaedco')) return 'KD'
  if (value.includes('bedc')) return 'BEN'
  if (value.includes('eedc')) return 'ENU'
  if (value.includes('yedc')) return 'YOL'
  if (value.includes('phed')) return 'PH'
  if (value.includes('system')) return 'SYS'

  return value.slice(0, 3).toUpperCase()
}

function DetailItem({
  label,
  value,
  full = false,
  highlight = false,
}: {
  label: string
  value?: string
  full?: boolean
  highlight?: boolean
}) {
  if (!value) return null

  return (
    <div
      className={`rounded-xl border p-4 ${
        highlight
          ? 'border-emerald-500/30 bg-emerald-500/10'
          : 'border-slate-700 bg-slate-900/60'
      } ${full ? 'sm:col-span-2' : ''}`}
    >
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p className={`mt-2 break-all text-sm font-medium ${highlight ? 'text-emerald-300' : 'text-white'}`}>
        {value}
      </p>
    </div>
  )
}

export default function WalletPage() {
  const supabase = createClient()

  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const loadHistory = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession()

        if (!session?.user) return

        const token = getStoredToken()
        if (!token) return

        const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000'

        const response = await fetch(`${backendUrl}/api/wallet/transactions?limit=100`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.error || 'Failed to load transactions')
        }

        const rows: ApiTransaction[] = Array.isArray(data?.transactions) ? data.transactions : []

        setTransactions(
          rows.map((t) => ({
            id: String(t.id),
            date: formatDate(t.transaction_date || t.created_at),
            description: t.description || 'Transaction',
            amount: Number(t.amount || 0),
            type: (t.type || 'debit') as 'credit' | 'debit',
            status: String(t.status || 'completed'),
            reference: firstNonEmpty([t.reference, t.external_reference, t.id]),
            transactionId: firstNonEmpty([t.transaction_id, t.reference, t.id]),
            invoiceNumber: firstNonEmpty([t.invoice_number, t.receipt_number]),
            provider: normalizeText(String(t.service_provider || t.provider || 'System')),
            service: normalizeText(String(t.service || t.service_type || t.transaction_type || 'Wallet')),
            recipient: firstNonEmpty([t.recipient]),
            token: firstNonEmpty([t.token]),
            units: firstNonEmpty([t.units]),
            raw: t,
          }))
        )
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

                      <div className="h-10 w-10 shrink-0 rounded-lg bg-slate-800 border border-slate-600 flex items-center justify-center text-[10px] font-bold text-slate-200">
                        {getProviderBadge(txn.provider || txn.service)}
                      </div>

                      <div className="min-w-0">
                        <p className="text-sm sm:text-base text-white break-words">{txn.description}</p>
                        <div className="mt-2 space-y-1 text-xs sm:text-sm text-slate-400">
                          <p>{txn.date}</p>
                          <p>Status: {txn.status}</p>
                          <p>Service: {txn.service}</p>
                          <p>Provider: {txn.provider}</p>
                          <p className="break-all">Transaction ID: {txn.transactionId}</p>
                          {txn.invoiceNumber ? (
                            <p className="break-all">Invoice Number: {txn.invoiceNumber}</p>
                          ) : null}
                          {txn.recipient ? (
                            <p className="break-all">Meter / Recipient: {txn.recipient}</p>
                          ) : null}
                          {txn.token ? (
                            <p className="break-all text-emerald-400 font-medium">Electricity Token: {txn.token}</p>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    <div className="text-left lg:text-right shrink-0">
                      <p className={`text-sm sm:text-base font-semibold ${txn.type === 'credit' ? 'text-emerald-400' : 'text-red-400'}`}>
                        {txn.type === 'credit' ? '+' : '-'}{formatAmount(txn.amount)}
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

      {selectedTransaction && (
        <div
          className="fixed inset-0 z-50 bg-black/70"
          onClick={() => setSelectedTransaction(null)}
        >
          <div
            className="absolute inset-x-0 bottom-0 top-[5%] bg-slate-950 p-6 rounded-t-2xl overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-6 flex items-start gap-4">
              <div className="h-12 w-12 rounded-xl bg-slate-800 border border-slate-600 flex items-center justify-center text-xs font-bold text-slate-200">
                {getProviderBadge(selectedTransaction.provider || selectedTransaction.service)}
              </div>

              <div>
                <h2 className="text-xl font-bold text-white">Transaction Details</h2>
                <p className="text-sm text-slate-400 mt-1">{selectedTransaction.date}</p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <DetailItem label="Description" value={selectedTransaction.description} full />
              <DetailItem label="Amount" value={formatAmount(selectedTransaction.amount)} />
              <DetailItem label="Type" value={selectedTransaction.type} />
              <DetailItem label="Status" value={selectedTransaction.status} />
              <DetailItem label="Service" value={selectedTransaction.service} />
              <DetailItem label="Provider" value={selectedTransaction.provider} />
              <DetailItem label="Transaction ID" value={selectedTransaction.transactionId} full />
              {selectedTransaction.invoiceNumber ? (
                <DetailItem label="Invoice Number" value={selectedTransaction.invoiceNumber} full />
              ) : null}
              {selectedTransaction.reference ? (
                <DetailItem label="Reference" value={selectedTransaction.reference} full />
              ) : null}
              {selectedTransaction.recipient ? (
                <DetailItem label="Meter Number / Recipient" value={selectedTransaction.recipient} full />
              ) : null}
              {selectedTransaction.token ? (
                <DetailItem label="Electricity Token" value={selectedTransaction.token} full highlight />
              ) : null}
              {selectedTransaction.units ? (
                <DetailItem label="Units" value={selectedTransaction.units} highlight />
              ) : null}
            </div>

            <div className="mt-6">
              <Button onClick={() => setSelectedTransaction(null)}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}