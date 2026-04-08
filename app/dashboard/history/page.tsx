'use client'

import { useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import ServiceBackButton from '@/components/dashboard/service-back-button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

type TransactionRow = {
  id: string
  service_type: string | null
  provider: string | null
  recipient: string | null
  amount: number | string | null
  status: string | null
  external_reference: string | null
  payload: any
  response: any
  created_at: string
}

function formatMoney(value: number | string | null | undefined) {
  const amount = Number(value || 0)
  return `₦${amount.toLocaleString()}`
}

function formatDate(value?: string | null) {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString()
}

function titleCase(value: string | null | undefined) {
  return String(value || '')
    .replace(/[_-]/g, ' ')
    .replace(/\b\w/g, (s) => s.toUpperCase())
}

function safeString(value: unknown) {
  if (value === null || value === undefined) return ''
  return String(value)
}

function extractElectricityToken(tx: TransactionRow | null) {
  if (!tx) return ''

  const sources = [
    tx.response?.token,
    tx.response?.Token,
    tx.response?.purchased_code,
    tx.response?.PurchasedCode,
    tx.response?.mainToken,
    tx.response?.MainToken,
    tx.response?.content?.token,
    tx.response?.content?.Token,
    tx.response?.content?.tokens?.token,
    tx.response?.content?.transactions?.token,
    tx.response?.content?.electricity_token,
    tx.response?.content?.ElectricityToken,
    tx.response?.content?.PurchasedCode,
    tx.response?.content?.purchased_code,
    tx.payload?.token,
    tx.payload?.Token,
    tx.payload?.electricityToken,
    tx.payload?.electricity_token,
  ]

  const found = sources.find((item) => typeof item === 'string' && item.trim().length > 0)
  return found ? String(found).trim() : ''
}

function extractUnits(tx: TransactionRow | null) {
  if (!tx) return ''
  const sources = [
    tx.response?.units,
    tx.response?.Units,
    tx.response?.content?.units,
    tx.response?.content?.Units,
    tx.response?.content?.tokenUnits,
    tx.response?.content?.TokenUnits,
    tx.payload?.units,
  ]
  const found = sources.find((item) => item !== undefined && item !== null && String(item).trim() !== '')
  return found ? String(found) : ''
}

function extractCustomerName(tx: TransactionRow | null) {
  if (!tx) return ''
  const sources = [
    tx.payload?.customerName,
    tx.payload?.customer_name,
    tx.response?.customerName,
    tx.response?.customer_name,
    tx.response?.Customer_Name,
    tx.response?.content?.customer_name,
    tx.response?.content?.Customer_Name,
    tx.response?.content?.name,
    tx.response?.name,
  ]

  const found = sources.find((item) => typeof item === 'string' && item.trim().length > 0)
  return found ? String(found).trim() : ''
}

function extractMeterNumber(tx: TransactionRow | null) {
  if (!tx) return ''
  const sources = [
    tx.recipient,
    tx.payload?.meterNumber,
    tx.payload?.meter_number,
    tx.response?.meterNumber,
    tx.response?.meter_number,
    tx.response?.content?.meter_number,
  ]

  const found = sources.find((item) => typeof item === 'string' && item.trim().length > 0)
  return found ? String(found).trim() : ''
}

function extractPhone(tx: TransactionRow | null) {
  if (!tx) return ''
  const sources = [
    tx.payload?.phone,
    tx.payload?.phoneNumber,
    tx.payload?.phone_number,
    tx.response?.phone,
    tx.response?.phone_number,
    tx.response?.content?.phone,
  ]
  const found = sources.find((item) => typeof item === 'string' && item.trim().length > 0)
  return found ? String(found).trim() : ''
}

function getStatusClasses(status: string | null | undefined) {
  const normalized = safeString(status).toLowerCase()

  if (normalized === 'completed' || normalized === 'success' || normalized === 'successful') {
    return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
  }

  if (normalized === 'pending') {
    return 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20'
  }

  if (normalized === 'failed') {
    return 'bg-red-500/10 text-red-400 border border-red-500/20'
  }

  return 'bg-slate-500/10 text-slate-300 border border-slate-500/20'
}

export default function HistoryPage() {
  const supabase = createClient()

  const [transactions, setTransactions] = useState<TransactionRow[]>([])
  const [selectedTransaction, setSelectedTransaction] = useState<TransactionRow | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | 'airtime' | 'data' | 'electricity' | 'cable'>('all')
  const [copyMessage, setCopyMessage] = useState('')

  const selectedToken = useMemo(() => extractElectricityToken(selectedTransaction), [selectedTransaction])
  const selectedUnits = useMemo(() => extractUnits(selectedTransaction), [selectedTransaction])
  const selectedCustomerName = useMemo(() => extractCustomerName(selectedTransaction), [selectedTransaction])
  const selectedMeterNumber = useMemo(() => extractMeterNumber(selectedTransaction), [selectedTransaction])
  const selectedPhone = useMemo(() => extractPhone(selectedTransaction), [selectedTransaction])

  const loadTransactions = async () => {
    try {
      setIsLoading(true)
      setMessage('')

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()

      if (userError || !user) {
        throw new Error('Please log in again.')
      }

      const { data, error } = await supabase
        .from('service_transactions')
        .select('id, service_type, provider, recipient, amount, status, external_reference, payload, response, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (error) {
        throw new Error(error.message)
      }

      setTransactions((data || []) as TransactionRow[])
    } catch (error: any) {
      setMessage(error.message || 'Failed to load transaction history')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void loadTransactions()
  }, [])

  const filteredTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      const matchesFilter = filter === 'all' ? true : safeString(tx.service_type).toLowerCase() === filter

      const haystack = [
        tx.service_type,
        tx.provider,
        tx.recipient,
        tx.external_reference,
        extractCustomerName(tx),
        extractElectricityToken(tx),
      ]
        .map((item) => safeString(item).toLowerCase())
        .join(' ')

      const matchesSearch = haystack.includes(search.trim().toLowerCase())

      return matchesFilter && matchesSearch
    })
  }, [transactions, filter, search])

  const handleCopy = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopyMessage(`${label} copied`)
      setTimeout(() => setCopyMessage(''), 2000)
    } catch {
      setCopyMessage(`Failed to copy ${label.toLowerCase()}`)
      setTimeout(() => setCopyMessage(''), 2000)
    }
  }

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6">
      <ServiceBackButton />

      <div className="flex flex-col gap-2">
        <h1 className="text-2xl sm:text-3xl font-bold text-white">History</h1>
        <p className="text-slate-400">
          View all transactions and open any item to see full details, including electricity token.
        </p>
      </div>

      <Card className="bg-slate-900 border-slate-800 text-white">
        <CardHeader>
          <CardTitle>Transaction History</CardTitle>
          <CardDescription className="text-slate-400">
            Tap any transaction to see full details.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by provider, meter, token, reference..."
              className="bg-slate-800 border-slate-700 text-white md:col-span-2"
            />

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value as any)}
              className="w-full rounded-md bg-slate-800 border border-slate-700 text-white px-3 py-2"
            >
              <option value="all">All services</option>
              <option value="airtime">Airtime</option>
              <option value="data">Data</option>
              <option value="electricity">Electricity</option>
              <option value="cable">Cable</option>
            </select>
          </div>

          <div className="flex gap-3">
            <Button
              type="button"
              onClick={() => void loadTransactions()}
              className="bg-blue-600 hover:bg-blue-700"
            >
              Refresh
            </Button>

            {copyMessage ? (
              <div className="rounded-md border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">
                {copyMessage}
              </div>
            ) : null}
          </div>

          {message ? (
            <div className="rounded-md border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
              {message}
            </div>
          ) : null}

          {isLoading ? (
            <div className="rounded-md border border-slate-700 bg-slate-800 p-4 text-slate-300">
              Loading history...
            </div>
          ) : filteredTransactions.length === 0 ? (
            <div className="rounded-md border border-slate-700 bg-slate-800 p-4 text-slate-300">
              No transactions found.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredTransactions.map((tx) => {
                const token = extractElectricityToken(tx)
                const customerName = extractCustomerName(tx)

                return (
                  <button
                    key={tx.id}
                    type="button"
                    onClick={() => setSelectedTransaction(tx)}
                    className="w-full rounded-2xl border border-slate-700 bg-slate-800 p-4 text-left transition hover:border-slate-500"
                  >
                    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-lg font-semibold text-white">
                            {titleCase(tx.service_type)}
                          </span>
                          <span className={`rounded-full px-2.5 py-1 text-xs ${getStatusClasses(tx.status)}`}>
                            {titleCase(tx.status)}
                          </span>
                        </div>

                        <p className="text-sm text-slate-300">
                          {titleCase(tx.provider)} {tx.recipient ? `• ${tx.recipient}` : ''}
                        </p>

                        {customerName ? (
                          <p className="text-xs text-slate-400">Name: {customerName}</p>
                        ) : null}

                        {safeString(tx.service_type).toLowerCase() === 'electricity' && token ? (
                          <p className="text-xs text-emerald-400">
                            Token: {token}
                          </p>
                        ) : null}

                        <p className="text-xs text-slate-500">
                          {formatDate(tx.created_at)}
                        </p>
                      </div>

                      <div className="space-y-1 text-left md:text-right">
                        <p className="text-lg font-bold text-emerald-400">
                          {formatMoney(tx.amount)}
                        </p>
                        <p className="text-xs text-slate-400">
                          Ref: {tx.external_reference || '-'}
                        </p>
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {selectedTransaction ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-6">
          <div className="w-full max-w-2xl rounded-t-3xl border border-slate-800 bg-slate-950 text-white sm:rounded-3xl">
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
              <div>
                <h2 className="text-xl font-bold">
                  {titleCase(selectedTransaction.service_type)} Details
                </h2>
                <p className="text-sm text-slate-400">
                  {formatDate(selectedTransaction.created_at)}
                </p>
              </div>

              <Button
                type="button"
                variant="outline"
                onClick={() => setSelectedTransaction(null)}
                className="border-slate-700 bg-slate-900 text-white hover:bg-slate-800"
              >
                Close
              </Button>
            </div>

            <div className="max-h-[80vh] space-y-4 overflow-y-auto p-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
                  <p className="text-xs uppercase text-slate-500">Service</p>
                  <p className="mt-1 font-semibold">{titleCase(selectedTransaction.service_type)}</p>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
                  <p className="text-xs uppercase text-slate-500">Status</p>
                  <p className="mt-1 font-semibold">{titleCase(selectedTransaction.status)}</p>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
                  <p className="text-xs uppercase text-slate-500">Provider</p>
                  <p className="mt-1 font-semibold">{titleCase(selectedTransaction.provider)}</p>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
                  <p className="text-xs uppercase text-slate-500">Amount</p>
                  <p className="mt-1 font-semibold text-emerald-400">
                    {formatMoney(selectedTransaction.amount)}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900 p-4 sm:col-span-2">
                  <p className="text-xs uppercase text-slate-500">Reference</p>
                  <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <p className="break-all font-semibold">{selectedTransaction.external_reference || '-'}</p>
                    {selectedTransaction.external_reference ? (
                      <Button
                        type="button"
                        onClick={() => void handleCopy(selectedTransaction.external_reference || '', 'Reference')}
                        className="bg-blue-600 hover:bg-blue-700"
                      >
                        Copy Reference
                      </Button>
                    ) : null}
                  </div>
                </div>

                {selectedCustomerName ? (
                  <div className="rounded-xl border border-slate-800 bg-slate-900 p-4 sm:col-span-2">
                    <p className="text-xs uppercase text-slate-500">Customer Name</p>
                    <p className="mt-1 font-semibold">{selectedCustomerName}</p>
                  </div>
                ) : null}

                {selectedMeterNumber ? (
                  <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
                    <p className="text-xs uppercase text-slate-500">Recipient / Meter / IUC</p>
                    <p className="mt-1 break-all font-semibold">{selectedMeterNumber}</p>
                  </div>
                ) : null}

                {selectedPhone ? (
                  <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
                    <p className="text-xs uppercase text-slate-500">Phone</p>
                    <p className="mt-1 font-semibold">{selectedPhone}</p>
                  </div>
                ) : null}
              </div>

              {safeString(selectedTransaction.service_type).toLowerCase() === 'electricity' ? (
                <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-4">
                  <p className="text-xs uppercase tracking-wide text-emerald-300">Electricity Token</p>

                  {selectedToken ? (
                    <>
                      <div className="mt-2 rounded-xl border border-emerald-500/20 bg-slate-950 p-4">
                        <p className="break-all text-lg font-bold text-emerald-400">
                          {selectedToken}
                        </p>
                        {selectedUnits ? (
                          <p className="mt-2 text-sm text-slate-300">
                            Units: {selectedUnits}
                          </p>
                        ) : null}
                      </div>

                      <div className="mt-3 flex flex-wrap gap-3">
                        <Button
                          type="button"
                          onClick={() => void handleCopy(selectedToken, 'Token')}
                          className="bg-emerald-600 hover:bg-emerald-700"
                        >
                          Copy Token
                        </Button>

                        {selectedMeterNumber ? (
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => void handleCopy(selectedMeterNumber, 'Meter number')}
                            className="border-slate-700 bg-slate-900 text-white hover:bg-slate-800"
                          >
                            Copy Meter Number
                          </Button>
                        ) : null}
                      </div>
                    </>
                  ) : (
                    <div className="mt-2 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
                      No token was found in this transaction record.  
                      Save the provider token into `service_transactions.response` during electricity purchase.
                    </div>
                  )}
                </div>
              ) : null}

              <div className="grid grid-cols-1 gap-4">
                <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
                  <p className="mb-3 text-sm font-semibold text-slate-300">Payload</p>
                  <pre className="overflow-x-auto whitespace-pre-wrap break-words text-xs text-slate-400">
                    {JSON.stringify(selectedTransaction.payload || {}, null, 2)}
                  </pre>
                </div>

                <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
                  <p className="mb-3 text-sm font-semibold text-slate-300">Response</p>
                  <pre className="overflow-x-auto whitespace-pre-wrap break-words text-xs text-slate-400">
                    {JSON.stringify(selectedTransaction.response || {}, null, 2)}
                  </pre>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}