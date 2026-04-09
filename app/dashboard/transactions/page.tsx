'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { DashboardHeader } from '@/components/dashboard/header'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'

interface RawTransaction {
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
  status: 'completed' | 'pending' | 'failed' | string
  category: string
  paymentMethod?: string
  reference?: string
  raw: RawTransaction
}

function formatNaira(amount: number) {
  return `₦${Number(amount || 0).toFixed(2)}`
}

function formatDate(value?: string | null) {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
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

function extractToken(raw?: RawTransaction | null) {
  if (!raw) return ''
  return firstNonEmpty([
    raw.token,
    raw.electricity_token,
    raw.response?.token,
    raw.response?.Token,
    raw.response?.extractedToken,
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
    raw.payload?.electricity_token,
  ])
}

function extractUnits(raw?: RawTransaction | null) {
  if (!raw) return ''
  return firstNonEmpty([
    raw.units,
    raw.response?.units,
    raw.response?.Units,
    raw.response?.extractedUnits,
    raw.response?.purchaseResponse?.units,
    raw.response?.requeryResponse?.units,
    raw.response?.content?.units,
    raw.response?.content?.Units,
  ])
}

function extractTransactionId(raw?: RawTransaction | null) {
  if (!raw) return ''
  return firstNonEmpty([
    raw.transactionId,
    raw.transaction_id,
    raw.response?.transactionId,
    raw.response?.transaction_id,
    raw.response?.extractedTransactionId,
    raw.response?.purchaseResponse?.transactionId,
    raw.response?.purchaseResponse?.transaction_id,
    raw.response?.requeryResponse?.transactionId,
    raw.response?.requeryResponse?.transaction_id,
    raw.response?.content?.transactionId,
    raw.response?.content?.transaction_id,
    raw.response?.content?.transactions?.transactionId,
    raw.response?.content?.transactions?.transaction_id,
  ])
}

function extractReceiptNumber(raw?: RawTransaction | null) {
  if (!raw) return ''
  return firstNonEmpty([
    raw.receipt_number,
    raw.receiptNumber,
    raw.response?.receiptNumber,
    raw.response?.receipt_number,
    raw.response?.extractedReceiptNumber,
    raw.response?.purchaseResponse?.receiptNumber,
    raw.response?.purchaseResponse?.receipt_number,
    raw.response?.requeryResponse?.receiptNumber,
    raw.response?.requeryResponse?.receipt_number,
    raw.response?.content?.receiptNumber,
    raw.response?.content?.receipt_number,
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

function DetailItem({
  label,
  value,
  onCopy,
}: {
  label: string
  value?: string
  onCopy?: (value: string, label: string) => void
}) {
  if (!value) return null

  return (
    <div className="rounded-xl border border-border bg-card/40 p-4">
      <p className="text-xs text-muted-foreground mb-2 uppercase tracking-wide">{label}</p>
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <p className="text-sm font-medium break-all">{value}</p>
        {onCopy ? (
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
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null)
  const [copyMessage, setCopyMessage] = useState('')

  useEffect(() => {
    const loadTransactions = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession()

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

        const formatted: Transaction[] = (data.transactions || []).map((t: RawTransaction) => ({
          id: t.id,
          date: formatDate(t.created_at),
          description: t.description || 'Transaction',
          amount: Number(t.amount || 0),
          type: (t.type || 'debit') as 'credit' | 'debit',
          status: t.status || 'completed',
          category: t.transaction_type || t.provider || 'wallet',
          paymentMethod: t.provider || '',
          reference: t.reference || t.external_reference || '',
          raw: t,
        }))

        setTransactions(formatted)
      } catch (error) {
        console.error('Failed to load transactions:', error)
      } finally {
        setIsLoading(false)
      }
    }

    loadTransactions()
  }, [router, supabase])

  useEffect(() => {
    if (!selectedTransaction) return
    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = originalOverflow
    }
  }, [selectedTransaction])

  const filteredTransactions = useMemo(() => {
    let filtered = [...transactions]

    if (filterType !== 'all') {
      filtered = filtered.filter((t) => t.type === filterType)
    }

    if (searchTerm) {
      const q = searchTerm.toLowerCase()
      filtered = filtered.filter(
        (t) =>
          t.description.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          (t.reference || '').toLowerCase().includes(q) ||
          extractToken(t.raw).toLowerCase().includes(q) ||
          extractTransactionId(t.raw).toLowerCase().includes(q)
      )
    }

    return filtered
  }, [transactions, filterType, searchTerm])

  const totalCredit = transactions
    .filter((t) => t.type === 'credit' && String(t.status).toLowerCase() === 'completed')
    .reduce((sum, t) => sum + Number(t.amount || 0), 0)

  const totalDebit = transactions
    .filter((t) => t.type === 'debit' && String(t.status).toLowerCase() === 'completed')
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
  const selectedToken = extractToken(selectedRaw)
  const selectedUnits = extractUnits(selectedRaw)
  const selectedTransactionId = extractTransactionId(selectedRaw)
  const selectedReceiptNumber = extractReceiptNumber(selectedRaw)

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
                  placeholder="Search by description, category, token, transaction ID or reference..."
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
              <div className="space-y-2">
                {filteredTransactions.map((transaction) => (
                  <button
                    key={transaction.id}
                    type="button"
                    onClick={() => setSelectedTransaction(transaction)}
                    className="w-full flex flex-col md:flex-row md:items-center md:justify-between gap-4 p-4 rounded-lg bg-card/50 border border-border/50 hover:border-primary/40 transition text-left"
                  >
                    <div className="flex items-center gap-4 flex-1">
                      <div
                        className={`w-10 h-10 rounded-lg flex items-center justify-center text-xs font-bold ${
                          transaction.type === 'credit'
                            ? 'bg-accent/20 text-accent'
                            : 'bg-primary/20 text-primary'
                        }`}
                      >
                        {transaction.type === 'credit' ? '↓' : '↑'}
                      </div>

                      <div className="flex-1">
                        <p className="text-sm font-medium">{transaction.description}</p>
                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                          <Badge variant="outline" className="text-xs">{transaction.category}</Badge>
                          <span className="text-xs text-muted-foreground">{transaction.date}</span>
                          {transaction.paymentMethod && (
                            <span className="text-xs text-muted-foreground">{transaction.paymentMethod}</span>
                          )}
                        </div>

                        {selectedTransactionId ? null : null}

                        {extractToken(transaction.raw) ? (
                          <p className="text-xs text-green-400 mt-2 break-all">
                            Token: {extractToken(transaction.raw)}
                          </p>
                        ) : null}

                        {extractTransactionId(transaction.raw) ? (
                          <p className="text-xs text-muted-foreground mt-1 break-all">
                            Transaction ID: {extractTransactionId(transaction.raw)}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="text-left md:text-right">
                      <p
                        className={`text-sm font-semibold ${
                          transaction.type === 'credit' ? 'text-accent' : 'text-foreground'
                        }`}
                      >
                        {transaction.type === 'credit' ? '+' : '-'}
                        {formatNaira(transaction.amount)}
                      </p>
                      <Badge variant="outline" className={`text-xs ${getStatusColor(transaction.status)}`}>
                        {transaction.status}
                      </Badge>
                    </div>
                  </button>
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
              <div>
                <h3 className="text-lg md:text-xl font-bold">Transaction Details</h3>
                <p className="text-sm text-muted-foreground">{selectedTransaction.date}</p>
              </div>
              <Button type="button" variant="outline" onClick={() => setSelectedTransaction(null)}>
                Close
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <DetailItem label="Description" value={selectedTransaction.description} />
                <DetailItem label="Amount" value={formatNaira(selectedTransaction.amount)} />
                <DetailItem label="Type" value={selectedTransaction.type} />
                <DetailItem label="Status" value={selectedTransaction.status} />
                <DetailItem label="Category" value={selectedTransaction.category} />
                <DetailItem label="Provider" value={selectedTransaction.paymentMethod} />
                <DetailItem
                  label="Reference"
                  value={selectedTransaction.reference}
                  onCopy={handleCopy}
                />
                <DetailItem
                  label="Recipient"
                  value={firstNonEmpty([selectedRaw?.recipient, selectedRaw?.payload?.meterNumber])}
                  onCopy={handleCopy}
                />
                <DetailItem
                  label="Transaction ID"
                  value={selectedTransactionId}
                  onCopy={handleCopy}
                />
                <DetailItem
                  label="Receipt Number"
                  value={selectedReceiptNumber}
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
              {selectedTransaction.reference ? (
                <Button type="button" onClick={() => handleCopy(selectedTransaction.reference || '', 'Reference')}>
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