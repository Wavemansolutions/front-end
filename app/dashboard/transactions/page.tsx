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
  service_type?: string
  transaction_id?: string
  vtpass_transaction_id?: string
  response?: any
  payload?: any
  [key: string]: any
}

interface Transaction {
  id: string
  date: string
  rawDate: string
  description: string
  amount: number
  type: 'credit' | 'debit'
  status: string
  category: string
  paymentMethod?: string
  reference?: string
  service: string
  transactionId: string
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

function normalizeServiceName(value: string) {
  return value
    .replace(/[_-]/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase())
}

function extractService(t: ApiTransaction) {
  return normalizeServiceName(
    firstNonEmpty([
      t.service_type,
      t.transaction_type,
      t.payload?.service_type,
      t.payload?.serviceType,
      t.response?.service_type,
      t.response?.serviceType,
      t.provider,
      'wallet',
    ])
  )
}

function extractTransactionId(t: ApiTransaction) {
  return firstNonEmpty([
    t.transaction_id,
    t.vtpass_transaction_id,
    t.response?.transactionId,
    t.response?.transaction_id,
    t.response?.extractedTransactionId,
    t.response?.purchaseResponse?.transactionId,
    t.response?.purchaseResponse?.transaction_id,
    t.response?.requeryResponse?.transactionId,
    t.response?.requeryResponse?.transaction_id,
    t.response?.content?.transactionId,
    t.response?.content?.transaction_id,
    t.response?.content?.transactions?.transactionId,
    t.response?.content?.transactions?.transaction_id,
    t.reference,
    t.external_reference,
    t.id,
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

export default function TransactionsPage() {
  const router = useRouter()
  const supabase = createClient()

  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [filterType, setFilterType] = useState<'all' | 'credit' | 'debit'>('all')
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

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

        const formatted: Transaction[] = (data.transactions || []).map((t: ApiTransaction) => ({
          id: String(t.id || ''),
          date: formatDate(t.created_at),
          rawDate: String(t.created_at || ''),
          description: t.description || 'Transaction',
          amount: Number(t.amount || 0),
          type: (t.type || 'debit') as 'credit' | 'debit',
          status: String(t.status || 'completed'),
          category: normalizeServiceName(String(t.transaction_type || t.provider || 'wallet')),
          paymentMethod: t.provider || '',
          reference: t.reference || t.external_reference || '',
          service: extractService(t),
          transactionId: extractTransactionId(t),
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
          (t.reference || '').toLowerCase().includes(q)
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
                  placeholder="Search by description, service, transaction ID or date..."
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
                    <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                      <div className="flex items-start gap-4 flex-1 min-w-0">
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
                            <p className="break-all">
                              <span className="font-medium text-foreground">Record ID:</span>{' '}
                              {transaction.id}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="text-left md:text-right shrink-0">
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
    </div>
  )
}