'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { DashboardHeader } from '@/components/dashboard/header'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'

interface ApiTransaction {
  id: string
  amount?: number | string
  type?: 'credit' | 'debit'
  status?: 'completed' | 'pending' | 'failed' | string
  description?: string
  transaction_type?: string
  provider?: string
  reference?: string
  external_reference?: string
  created_at?: string
  customer_email?: string
  recipient?: string
  service?: string
  service_type?: string
  service_provider?: string
  transaction_id?: string
  transaction_date?: string
  vtpass_reference?: string
  token?: string
  units?: string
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
  category: string
  paymentMethod?: string
  reference?: string
  service: string
  transactionId: string
  token?: string
  units?: string
  recipient?: string
  raw: ApiTransaction
}

function formatNaira(amount: number) {
  return `₦${Number(amount || 0).toFixed(2)}`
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
}

function extractToken(raw?: ApiTransaction | null) {
  if (!raw) return ''
  return firstNonEmpty([
    raw.token,
    raw.response?.extractedToken,
    raw.response?.token,
    raw.response?.Token,
    raw.response?.purchaseResponse?.token,
    raw.response?.purchaseResponse?.Token,
    raw.response?.purchaseResponse?.purchased_code,
    raw.response?.requeryResponse?.token,
    raw.response?.requeryResponse?.Token,
    raw.response?.requeryResponse?.purchased_code,
    raw.response?.content?.token,
    raw.response?.content?.Token,
    raw.response?.content?.purchased_code,
    raw.response?.content?.transactions?.token,
    raw.payload?.token,
  ])
}

function extractUnits(raw?: ApiTransaction | null) {
  if (!raw) return ''
  return firstNonEmpty([
    raw.units,
    raw.response?.extractedUnits,
    raw.response?.units,
    raw.response?.Units,
    raw.response?.purchaseResponse?.units,
    raw.response?.requeryResponse?.units,
    raw.response?.content?.units,
    raw.response?.content?.Units,
  ])
}

function extractTransactionId(raw?: ApiTransaction | null) {
  if (!raw) return ''
  return firstNonEmpty([
    raw.transaction_id,
    raw.response?.extractedTransactionId,
    raw.response?.transactionId,
    raw.response?.transaction_id,
    raw.response?.purchaseResponse?.transactionId,
    raw.response?.purchaseResponse?.transaction_id,
    raw.response?.requeryResponse?.transactionId,
    raw.response?.requeryResponse?.transaction_id,
    raw.response?.content?.transactionId,
    raw.response?.content?.transaction_id,
    raw.response?.content?.transactions?.transactionId,
    raw.response?.content?.transactions?.transaction_id,
    raw.reference,
    raw.external_reference,
    raw.id,
  ])
}

function getStatusColor(status: string) {
  switch ((status || '').toLowerCase()) {
    case 'completed':
    case 'success':
    case 'successful':
      return 'bg-green-500/10 text-green-400 border-green-500/20'
    case 'pending':
      return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'
    case 'failed':
      return 'bg-red-500/10 text-red-400 border-red-500/20'
    default:
      return 'bg-muted text-muted-foreground'
  }
}

function DetailBox({
  label,
  value,
  copyable = false,
  onCopy,
  full = false,
}: {
  label: string
  value?: string
  copyable?: boolean
  onCopy?: (value: string, label: string) => void
  full?: boolean
}) {
  if (!value) return null

  return (
    <div className={`rounded-xl border border-border bg-card/50 p-4 ${full ? 'md:col-span-2' : ''}`}>
      <p className="text-xs uppercase tracking-wide text-muted-foreground mb-2">{label}</p>
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <p className="text-sm font-medium break-all">{value}</p>
        {copyable && onCopy ? (
          <Button type="button" variant="outline" size="sm" onClick={() => onCopy(value, label)}>
            Copy
          </Button>
        ) : null}
      </div>
    </div>
  )
}

export default function TransactionsPage() {
  const router = useRouter()
  const supabase = createClient()

  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [filterType, setFilterType] = useState<'all' | 'credit' | 'debit'>('all')
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null)
  const [copyMessage, setCopyMessage] = useState('')

  useEffect(() => {
    const loadTransactions = async () => {
      try {
        setErrorMessage('')

        const {
          data: { session },
        } = await supabase.auth.getSession()

        if (!session?.user) {
          router.push('/login')
          return
        }

        const token = getStoredToken()
        if (!token) {
          router.push('/login')
          return
        }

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

        const formatted: Transaction[] = rows.map((t) => ({
          id: String(t.id || ''),
          date: formatDate(t.transaction_date || t.created_at),
          description: t.description || 'Transaction',
          amount: Number(t.amount || 0),
          type: (t.type || 'debit') as 'credit' | 'debit',
          status: String(t.status || 'completed'),
          category: normalizeText(String(t.transaction_type || t.provider || 'wallet')),
          paymentMethod: t.service_provider || t.provider || '',
          reference: t.vtpass_reference || t.reference || t.external_reference || '',
          service: normalizeText(String(t.service || t.service_type || t.transaction_type || t.provider || 'wallet')),
          transactionId: firstNonEmpty([
            t.transaction_id,
            t.reference,
            t.external_reference,
            t.id,
          ]),
          token: extractToken(t),
          units: extractUnits(t),
          recipient: t.recipient || '',
          raw: t,
        }))

        setTransactions(formatted)
      } catch (error: any) {
        console.error('Failed to load transactions:', error)
        setErrorMessage(error?.message || 'Failed to load transactions')
      } finally {
        setIsLoading(false)
      }
    }

    loadTransactions()
  }, [router, supabase])

  useEffect(() => {
    if (!selectedTransaction) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [selectedTransaction])

  const filteredTransactions = useMemo(() => {
    let filtered = [...transactions]

    if (filterType !== 'all') {
      filtered = filtered.filter((t) => t.type === filterType)
    }

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase()
      filtered = filtered.filter(
        (t) =>
          t.description.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          t.service.toLowerCase().includes(q) ||
          t.transactionId.toLowerCase().includes(q) ||
          t.date.toLowerCase().includes(q) ||
          (t.reference || '').toLowerCase().includes(q) ||
          (t.recipient || '').toLowerCase().includes(q)
      )
    }

    return filtered
  }, [transactions, filterType, searchTerm])

  const totalCredit = transactions
    .filter((t) => t.type === 'credit' && t.status.toLowerCase() === 'completed')
    .reduce((sum, t) => sum + Number(t.amount || 0), 0)

  const totalDebit = transactions
    .filter((t) => t.type === 'debit' && t.status.toLowerCase() === 'completed')
    .reduce((sum, t) => sum + Number(t.amount || 0), 0)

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

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <DashboardHeader />
        <div className="flex items-center justify-center h-screen">
          <div className="animate-pulse space-y-4">
            <div className="h-12 w-48 bg-muted rounded-lg" />
          </div>
        </div>
      </div>
    )
  }

  const selectedRaw = selectedTransaction?.raw || null
  const selectedToken = selectedTransaction?.token || extractToken(selectedRaw)
  const selectedUnits = selectedTransaction?.units || extractUnits(selectedRaw)
  const selectedTransactionId = selectedTransaction?.transactionId || extractTransactionId(selectedRaw)
  const selectedReference = selectedTransaction?.reference || firstNonEmpty([
    selectedRaw?.vtpass_reference,
    selectedRaw?.reference,
    selectedRaw?.external_reference,
  ])
  const selectedRecipient = selectedTransaction?.recipient || firstNonEmpty([
    selectedRaw?.recipient,
    selectedRaw?.payload?.meterNumber,
    selectedRaw?.payload?.billersCode,
  ])

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader />

      <main className="p-4 md:p-6 max-w-7xl mx-auto">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between mb-8">
          <div>
            <h2 className="text-3xl font-bold mb-2">Transactions</h2>
            <p className="text-muted-foreground">View all your real wallet transactions</p>
          </div>
          <Button type="button">Export</Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Credits</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-accent">{formatNaira(totalCredit)}</p>
              <p className="text-xs text-muted-foreground mt-1">Money received</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Debits</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-foreground">{formatNaira(totalDebit)}</p>
              <p className="text-xs text-muted-foreground mt-1">Money spent</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">Net Balance</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-primary">{formatNaira(totalCredit - totalDebit)}</p>
              <p className="text-xs text-muted-foreground mt-1">Current balance movement</p>
            </CardContent>
          </Card>
        </div>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-sm">Filters</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <label className="text-sm font-medium mb-2 block">Search</label>
                <Input
                  placeholder="Search by service, transaction ID, date, reference..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">Type</label>
                <div className="flex gap-2">
                  {['all', 'credit', 'debit'].map((type) => (
                    <Button
                      key={type}
                      variant={filterType === type ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setFilterType(type as 'all' | 'credit' | 'debit')}
                      className="capitalize"
                      type="button"
                    >
                      {type}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {copyMessage ? (
          <div className="mb-4 rounded-lg border border-green-500/20 bg-green-500/10 px-4 py-3 text-sm text-green-400">
            {copyMessage}
          </div>
        ) : null}

        {errorMessage ? (
          <div className="mb-6 rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
            {errorMessage}
          </div>
        ) : null}

        <Card>
          <CardHeader>
            <CardTitle>Transaction History ({filteredTransactions.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {filteredTransactions.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground">No transactions found</p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredTransactions.map((transaction) => (
                  <div
                    key={transaction.id}
                    className="rounded-xl border border-border/50 bg-card/50 p-4"
                  >
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                      <div className="flex items-start gap-4 flex-1 min-w-0">
                        <div className="shrink-0">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedTransaction(transaction)}
                            className="whitespace-nowrap"
                          >
                            View Details
                          </Button>
                        </div>

                        <div
                          className={`w-10 h-10 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                            transaction.type === 'credit'
                              ? 'bg-accent/20 text-accent'
                              : 'bg-primary/20 text-primary'
                          }`}
                        >
                          {transaction.type === 'credit' ? '↓' : '↑'}
                        </div>

                        <div className="min-w-0 flex-1 space-y-2">
                          <p className="text-sm font-medium">{transaction.description}</p>

                          <div className="flex items-center gap-2 flex-wrap">
                            <Badge variant="outline" className="text-xs">
                              {transaction.category}
                            </Badge>
                            {transaction.paymentMethod ? (
                              <Badge variant="outline" className="text-xs">
                                {transaction.paymentMethod}
                              </Badge>
                            ) : null}
                            <Badge
                              variant="outline"
                              className={`text-xs ${getStatusColor(transaction.status)}`}
                            >
                              {transaction.status}
                            </Badge>
                          </div>

                          <div className="space-y-1 text-xs text-muted-foreground">
                            <p className="break-all">
                              <span className="font-medium text-foreground">Service:</span>{' '}
                              {transaction.service}
                            </p>
                            <p className="break-all">
                              <span className="font-medium text-foreground">Transaction ID:</span>{' '}
                              {transaction.transactionId}
                            </p>
                            <p>
                              <span className="font-medium text-foreground">Date:</span>{' '}
                              {transaction.date}
                            </p>
                            {transaction.reference ? (
                              <p className="break-all">
                                <span className="font-medium text-foreground">Reference:</span>{' '}
                                {transaction.reference}
                              </p>
                            ) : null}
                            {transaction.recipient ? (
                              <p className="break-all">
                                <span className="font-medium text-foreground">Recipient:</span>{' '}
                                {transaction.recipient}
                              </p>
                            ) : null}
                            {transaction.token ? (
                              <p className="break-all text-emerald-500">
                                <span className="font-medium text-foreground">Token:</span>{' '}
                                {transaction.token}
                              </p>
                            ) : null}
                            {transaction.units ? (
                              <p>
                                <span className="font-medium text-foreground">Units:</span>{' '}
                                {transaction.units}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </div>

                      <div className="text-left lg:text-right shrink-0">
                        <p
                          className={`text-sm font-semibold ${
                            transaction.type === 'credit' ? 'text-accent' : 'text-foreground'
                          }`}
                        >
                          {transaction.type === 'credit' ? '+' : '-'}
                          {formatNaira(transaction.amount)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      {selectedTransaction ? (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm"
          onClick={() => setSelectedTransaction(null)}
        >
          <div
            className="absolute inset-x-0 bottom-0 top-[4%] sm:inset-6 rounded-t-3xl sm:rounded-3xl bg-background border border-border shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 md:px-6 py-4 border-b border-border">
              <div className="min-w-0">
                <h3 className="text-lg md:text-xl font-bold truncate">Transaction Details</h3>
                <p className="text-sm text-muted-foreground">{selectedTransaction.date}</p>
              </div>

              <Button type="button" variant="outline" onClick={() => setSelectedTransaction(null)}>
                Close
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <DetailBox label="Description" value={selectedTransaction.description} />
                <DetailBox label="Amount" value={formatNaira(selectedTransaction.amount)} />
                <DetailBox label="Type" value={selectedTransaction.type} />
                <DetailBox label="Status" value={selectedTransaction.status} />
                <DetailBox label="Service" value={selectedTransaction.service} />
                <DetailBox label="Category" value={selectedTransaction.category} />
                <DetailBox label="Provider" value={selectedTransaction.paymentMethod} />
                <DetailBox label="Date" value={selectedTransaction.date} />
                <DetailBox
                  label="Transaction ID"
                  value={selectedTransactionId}
                  copyable
                  onCopy={handleCopy}
                  full
                />
                <DetailBox
                  label="Reference"
                  value={selectedReference}
                  copyable
                  onCopy={handleCopy}
                  full
                />
                <DetailBox
                  label="Recipient"
                  value={selectedRecipient}
                  copyable
                  onCopy={handleCopy}
                />
                <DetailBox
                  label="Token"
                  value={selectedToken}
                  copyable
                  onCopy={handleCopy}
                />
                <DetailBox label="Units" value={selectedUnits} />
                <DetailBox
                  label="Record ID"
                  value={selectedTransaction.id}
                  copyable
                  onCopy={handleCopy}
                />
              </div>

              {selectedToken ? (
                <div className="rounded-2xl border border-green-500/20 bg-green-500/10 p-4">
                  <p className="text-xs uppercase tracking-wide text-green-400 mb-2">Electricity Token</p>
                  <div className="rounded-xl bg-background border border-border p-4">
                    <p className="text-lg md:text-xl font-bold text-green-400 break-all">{selectedToken}</p>
                    {selectedUnits ? (
                      <p className="text-sm text-muted-foreground mt-2">Units: {selectedUnits}</p>
                    ) : null}
                  </div>
                  <div className="mt-3">
                    <Button type="button" onClick={() => handleCopy(selectedToken, 'Token')}>
                      Copy Token
                    </Button>
                  </div>
                </div>
              ) : null}

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Raw Transaction Data</CardTitle>
                </CardHeader>
                <CardContent>
                  <pre className="text-xs overflow-x-auto whitespace-pre-wrap break-words">
                    {JSON.stringify(selectedRaw || {}, null, 2)}
                  </pre>
                </CardContent>
              </Card>
            </div>

            <div className="border-t border-border px-4 md:px-6 py-4 flex flex-wrap gap-3">
              {selectedReference ? (
                <Button type="button" onClick={() => handleCopy(selectedReference, 'Reference')}>
                  Copy Reference
                </Button>
              ) : null}

              <Button type="button" variant="outline" onClick={() => setSelectedTransaction(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}