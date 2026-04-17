'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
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
  response?: any
  payload?: any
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
  if (value.includes('showmax')) return 'SHW'
  if (value.includes('system')) return 'SYS'

  return value.slice(0, 3).toUpperCase()
}

function DetailItem({
  label,
  value,
  full = false,
  highlight = false,
  copyable = false,
}: {
  label: string
  value?: string
  full?: boolean
  highlight?: boolean
  copyable?: boolean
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

      <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <p className={`break-all text-sm font-medium ${highlight ? 'text-emerald-300' : 'text-white'}`}>
          {value}
        </p>

        {copyable ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="border-slate-600 bg-slate-800 text-white hover:bg-slate-700"
            onClick={() => navigator.clipboard.writeText(value)}
          >
            Copy
          </Button>
        ) : null}
      </div>
    </div>
  )
}

async function parseJsonSafely(response: Response) {
  const text = await response.text()

  try {
    return text ? JSON.parse(text) : {}
  } catch {
    return { error: text || 'Unexpected server response' }
  }
}

export default function WalletPage() {
  const router = useRouter()
  const supabase = createClient()

  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    const loadHistory = async () => {
      try {
        setIsLoading(true)
        setErrorMessage('')

        const {
          data: { session },
        } = await supabase.auth.getSession()

        if (!session?.user) {
          router.push('/login')
          return
        }

        const token = session.access_token || getStoredToken()

        if (!token) {
          throw new Error('Your session has expired. Please log in again.')
        }

        if (typeof window !== 'undefined') {
          localStorage.setItem('telecom_token', token)
        }

        const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL

        if (!backendUrl) {
          throw new Error('NEXT_PUBLIC_BACKEND_URL is missing on Vercel.')
        }

        const response = await fetch(`${backendUrl}/api/wallet/transactions?limit=100`, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          cache: 'no-store',
        })

        const data = await parseJsonSafely(response)

        if (!response.ok) {
          throw new Error(data?.error || 'Failed to load transactions')
        }

        const rows: ApiTransaction[] = Array.isArray(data?.transactions) ? data.transactions : []

        const normalized = rows.map((t) => ({
          id: String(t.id || ''),
          date: formatDate(t.transaction_date || t.created_at),
          description: firstNonEmpty([
            t.description,
            normalizeText(String(t.service || t.service_type || t.transaction_type || 'Transaction')),
          ]),
          amount: Number(t.amount || 0),
          type: (t.type || 'debit') as 'credit' | 'debit',
          status: String(t.status || 'completed'),
          reference: firstNonEmpty([t.reference, t.external_reference, t.id]),
          transactionId: firstNonEmpty([t.transaction_id, t.reference, t.external_reference, t.id]),
          invoiceNumber: firstNonEmpty([t.invoice_number, t.receipt_number]),
          provider: normalizeText(String(t.service_provider || t.provider || 'System')),
          service: normalizeText(String(t.service || t.service_type || t.transaction_type || 'Wallet')),
          recipient: firstNonEmpty([
            t.recipient,
            t.payload?.meterNumber,
            t.payload?.meter_number,
            t.payload?.billersCode,
            t.payload?.smartcardNumber,
            t.payload?.smartcard_number,
            t.payload?.phone,
            t.payload?.phoneNumber,
          ]),
          token: firstNonEmpty([
            t.token,
            t.response?.extractedToken,
            t.response?.token,
            t.response?.Token,
            t.response?.purchaseResponse?.token,
            t.response?.purchaseResponse?.Token,
            t.response?.purchaseResponse?.purchased_code,
            t.response?.requeryResponse?.token,
            t.response?.requeryResponse?.Token,
            t.response?.requeryResponse?.purchased_code,
            t.response?.content?.token,
            t.response?.content?.Token,
            t.response?.content?.purchased_code,
            t.response?.content?.transactions?.token,
            t.payload?.token,
          ]),
          units: firstNonEmpty([
            t.units,
            t.response?.extractedUnits,
            t.response?.units,
            t.response?.Units,
            t.response?.purchaseResponse?.units,
            t.response?.requeryResponse?.units,
            t.response?.content?.units,
            t.response?.content?.Units,
          ]),
          raw: t,
        }))

        setTransactions(normalized)
      } catch (error: any) {
        console.error('[wallet history] error loading transactions:', error)
        setTransactions([])
        setErrorMessage(error?.message || 'Failed to load transaction history')
      } finally {
        setIsLoading(false)
      }
    }

    loadHistory()
  }, [router, supabase])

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
        <h1 className="mb-2 text-2xl font-bold text-white sm:text-3xl md:text-4xl">History</h1>
        <p className="text-xs text-slate-400 sm:text-sm">View only your wallet transaction history</p>
      </div>

      <Card className="border-slate-700 bg-slate-800">
        <CardHeader>
          <CardTitle className="text-white">Transaction History</CardTitle>
          <CardDescription className="text-slate-400">
            All wallet credits and debits
          </CardDescription>
        </CardHeader>

        <CardContent>
          {isLoading ? (
            <div className="text-slate-400">Loading history...</div>
          ) : errorMessage ? (
            <div className="space-y-3">
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
                {errorMessage}
              </div>
              <Button
                type="button"
                onClick={() => window.location.reload()}
                className="bg-blue-600 hover:bg-blue-700"
              >
                Retry
              </Button>
            </div>
          ) : transactions.length > 0 ? (
            <div className="space-y-3">
              {transactions.map((txn) => (
                <div
                  key={txn.id}
                  className="rounded-xl border border-slate-700 bg-slate-900/50 p-4"
                >
                  <div className="flex min-w-0 flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="flex min-w-0 flex-1 items-start gap-4">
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

                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-600 bg-slate-800 text-[10px] font-bold text-slate-200">
                        {getProviderBadge(txn.provider || txn.service)}
                      </div>

                      <div className="min-w-0">
                        <p className="break-words text-sm text-white sm:text-base">{txn.description}</p>

                        <div className="mt-2 space-y-1 text-xs text-slate-400 sm:text-sm">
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
                            <p className="break-all font-medium text-emerald-400">
                              Electricity Token: {txn.token}
                            </p>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 text-left lg:text-right">
                      <p
                        className={`text-sm font-semibold sm:text-base ${
                          txn.type === 'credit' ? 'text-emerald-400' : 'text-red-400'
                        }`}
                      >
                        {txn.type === 'credit' ? '+' : '-'}
                        {formatAmount(txn.amount)}
                      </p>
                      <p className="text-xs capitalize text-slate-400">{txn.type}</p>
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
            className="absolute inset-x-0 bottom-0 top-[5%] overflow-y-auto rounded-t-2xl bg-slate-950 p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-6 flex items-start gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-600 bg-slate-800 text-xs font-bold text-slate-200">
                {getProviderBadge(selectedTransaction.provider || selectedTransaction.service)}
              </div>

              <div>
                <h2 className="text-xl font-bold text-white">Transaction Details</h2>
                <p className="mt-1 text-sm text-slate-400">{selectedTransaction.date}</p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <DetailItem label="Description" value={selectedTransaction.description} full />
              <DetailItem label="Amount" value={formatAmount(selectedTransaction.amount)} />
              <DetailItem label="Type" value={selectedTransaction.type} />
              <DetailItem label="Status" value={selectedTransaction.status} />
              <DetailItem label="Service" value={selectedTransaction.service} />
              <DetailItem label="Provider" value={selectedTransaction.provider} />
              <DetailItem
                label="Transaction ID"
                value={selectedTransaction.transactionId}
                full
                copyable
              />
              {selectedTransaction.reference ? (
                <DetailItem
                  label="Reference"
                  value={selectedTransaction.reference}
                  full
                  copyable
                />
              ) : null}
              {selectedTransaction.invoiceNumber ? (
                <DetailItem
                  label="Invoice Number"
                  value={selectedTransaction.invoiceNumber}
                  full
                  copyable
                />
              ) : null}
              {selectedTransaction.recipient ? (
                <DetailItem
                  label="Meter Number / Recipient"
                  value={selectedTransaction.recipient}
                  full
                  copyable
                />
              ) : null}
              {selectedTransaction.token ? (
                <DetailItem
                  label="Electricity Token"
                  value={selectedTransaction.token}
                  full
                  highlight
                  copyable
                />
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