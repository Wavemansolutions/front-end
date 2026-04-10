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
  token?: string
  units?: string | number
  provider_response?: any
  provider_payload?: any
  payload?: any
  response?: any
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
  token: string
  units: string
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
    .trim()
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

function extractToken(tx: RawTransaction) {
  return firstNonEmpty([
    tx.token,
    tx.response?.token,
    tx.response?.Token,
    tx.response?.extractedToken,
    tx.response?.purchaseResponse?.token,
    tx.response?.purchaseResponse?.Token,
    tx.response?.purchaseResponse?.purchased_code,
    tx.response?.requeryResponse?.token,
    tx.response?.requeryResponse?.Token,
    tx.response?.requeryResponse?.purchased_code,
    tx.response?.content?.token,
    tx.response?.content?.Token,
    tx.response?.content?.purchased_code,
    tx.response?.content?.transactions?.token,
    tx.provider_response?.token,
    tx.provider_response?.Token,
    tx.provider_response?.purchased_code,
    tx.provider_response?.content?.token,
    tx.provider_response?.content?.purchased_code,
    tx.payload?.token,
    tx.provider_payload?.token,
  ])
}

function extractUnits(tx: RawTransaction) {
  return firstNonEmpty([
    tx.units,
    tx.response?.units,
    tx.response?.Units,
    tx.response?.extractedUnits,
    tx.response?.purchaseResponse?.units,
    tx.response?.requeryResponse?.units,
    tx.response?.content?.units,
    tx.response?.content?.Units,
    tx.provider_response?.units,
    tx.provider_response?.Units,
    tx.provider_response?.content?.units,
  ])
}

function getProviderBadge(provider: string) {
  const value = String(provider || '').toLowerCase()

  if (!value) return 'WL'
  if (value.includes('mtn')) return 'MTN'
  if (value.includes('airtel')) return 'ART'
  if (value.includes('glo')) return 'GLO'
  if (value.includes('9mobile')) return '9M'
  if (value.includes('gotv')) return 'GOTV'
  if (value.includes('dstv')) return 'DSTV'
  if (value.includes('startimes')) return 'STAR'
  if (value.includes('ikeja')) return 'IK'
  if (value.includes('eko')) return 'EK'
  if (value.includes('abuja')) return 'ABJ'
  if (value.includes('jos')) return 'JOS'
  if (value.includes('ibadan')) return 'IB'
  if (value.includes('kaduna')) return 'KD'
  if (value.includes('benin')) return 'BEN'
  if (value.includes('enugu')) return 'ENU'
  if (value.includes('yola')) return 'YOL'
  if (value.includes('portharcourt')) return 'PH'
  if (value.includes('phed')) return 'PH'
  if (value.includes('system')) return 'SYS'

  return provider.slice(0, 3).toUpperCase()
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
              token: extractToken(t),
              units: extractUnits(t),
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

                      <div
                        className="h-10 w-10 shrink-0 rounded-lg bg-slate-800 border border-slate-600 flex items-center justify-center text-[10px] font-bold text-slate-200"
                      >
                        {getProviderBadge(txn.provider || txn.service)}
                      </div>

                      <div className="min-w-0">
                        <p className="text-sm sm:text-base text-white break-words">{txn.description}</p>
                        <div className="mt-2 space-y-1 text-xs sm:text-sm text-slate-400">
                          <p>{txn.date}</p>
                          <p>Status: {txn.status}</p>
                          <p>Service: {txn.service}</p>
                          <p>Provider: {normalizeText(txn.provider || 'system')}</p>
                          <p>Transaction ID: {txn.transactionId}</p>
                          {txn.providerTransactionId ? (
                            <p>Provider Transaction ID: {txn.providerTransactionId}</p>
                          ) : null}
                          {txn.token ? (
                            <p className="break-all text-emerald-400">Token: {txn.token}</p>
                          ) : null}
                          {txn.units ? <p>Units: {txn.units}</p> : null}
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
              <DetailItem label="Provider" value={normalizeText(selectedTransaction.provider || 'system')} />
              <DetailItem label="Transaction ID" value={selectedTransaction.transactionId} full />
              {selectedTransaction.providerTransactionId ? (
                <DetailItem
                  label="Provider Transaction ID"
                  value={selectedTransaction.providerTransactionId}
                  full
                />
              ) : null}
              {selectedTransaction.reference ? (
                <DetailItem label="Reference" value={selectedTransaction.reference} full />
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