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

function firstString(values: unknown[]) {
  const found = values.find((item) => typeof item === 'string' && item.trim().length > 0)
  return found ? String(found).trim() : ''
}

function firstAny(values: unknown[]) {
  const found = values.find((item) => item !== undefined && item !== null && String(item).trim() !== '')
  return found ? String(found).trim() : ''
}

function extractElectricityToken(tx: TransactionRow | null) {
  if (!tx) return ''

  return firstString([
    tx.response?.token,
    tx.response?.Token,
    tx.response?.purchased_code,
    tx.response?.PurchasedCode,
    tx.response?.mainToken,
    tx.response?.MainToken,
    tx.response?.extractedToken,
    tx.response?.content?.token,
    tx.response?.content?.Token,
    tx.response?.content?.tokens?.token,
    tx.response?.content?.transactions?.token,
    tx.response?.content?.electricity_token,
    tx.response?.content?.ElectricityToken,
    tx.response?.content?.PurchasedCode,
    tx.response?.content?.purchased_code,
    tx.response?.requery?.token,
    tx.response?.requery?.content?.token,
    tx.payload?.token,
    tx.payload?.Token,
    tx.payload?.electricityToken,
    tx.payload?.electricity_token,
  ])
}

function extractUnits(tx: TransactionRow | null) {
  if (!tx) return ''

  return firstAny([
    tx.response?.units,
    tx.response?.Units,
    tx.response?.extractedUnits,
    tx.response?.content?.units,
    tx.response?.content?.Units,
    tx.response?.content?.tokenUnits,
    tx.response?.content?.TokenUnits,
    tx.response?.requery?.units,
    tx.response?.requery?.content?.units,
    tx.payload?.units,
  ])
}

function extractCustomerName(tx: TransactionRow | null) {
  if (!tx) return ''

  return firstString([
    tx.payload?.customerName,
    tx.payload?.customer_name,
    tx.response?.customerName,
    tx.response?.customer_name,
    tx.response?.Customer_Name,
    tx.response?.verifiedName,
    tx.response?.content?.customer_name,
    tx.response?.content?.Customer_Name,
    tx.response?.content?.name,
    tx.response?.name,
  ])
}

function extractMeterNumber(tx: TransactionRow | null) {
  if (!tx) return ''

  return firstString([
    tx.recipient,
    tx.payload?.meterNumber,
    tx.payload?.meter_number,
    tx.response?.meterNumber,
    tx.response?.meter_number,
    tx.response?.content?.meter_number,
  ])
}

function extractPhone(tx: TransactionRow | null) {
  if (!tx) return ''

  return firstString([
    tx.payload?.phone,
    tx.payload?.phoneNumber,
    tx.payload?.phone_number,
    tx.response?.phone,
    tx.response?.phone_number,
    tx.response?.content?.phone,
  ])
}

function extractEmail(tx: TransactionRow | null) {
  if (!tx) return ''

  return firstString([
    tx.payload?.email,
    tx.payload?.customer_email,
    tx.response?.email,
    tx.response?.customer_email,
    tx.response?.content?.email,
  ])
}

function extractMeterType(tx: TransactionRow | null) {
  if (!tx) return ''

  return firstString([
    tx.payload?.meterType,
    tx.payload?.meter_type,
    tx.response?.verifiedMeterType,
    tx.response?.meterType,
    tx.response?.meter_type,
    tx.response?.content?.meter_type,
    tx.response?.content?.type,
  ])
}

function extractAddress(tx: TransactionRow | null) {
  if (!tx) return ''

  return firstString([
    tx.payload?.verifiedAddress,
    tx.response?.verifiedAddress,
    tx.response?.address,
    tx.response?.Address,
    tx.response?.content?.address,
    tx.response?.content?.Address,
  ])
}

function extractServiceBand(tx: TransactionRow | null) {
  if (!tx) return ''

  return firstString([
    tx.payload?.verifiedServiceBand,
    tx.response?.verifiedServiceBand,
    tx.response?.serviceBand,
    tx.response?.service_band,
    tx.response?.content?.service_band,
    tx.response?.content?.Service_Band,
  ])
}

function extractVariationCode(tx: TransactionRow | null) {
  if (!tx) return ''

  return firstString([
    tx.payload?.variationCode,
    tx.payload?.variation_code,
    tx.response?.variationCode,
    tx.response?.variation_code,
    tx.response?.content?.variation_code,
    tx.response?.purchaseResponse?.variation_code,
    tx.response?.requeryResponse?.variation_code,
  ])
}

function extractVtpassTransactionId(tx: TransactionRow | null) {
  if (!tx) return ''

  return firstString([
    tx.response?.vtpassTransactionId,
    tx.response?.transactionId,
    tx.response?.transaction_id,
    tx.response?.TransactionId,
    tx.response?.TransactionID,
    tx.response?.content?.transactionId,
    tx.response?.content?.transaction_id,
    tx.response?.content?.TransactionId,
    tx.response?.content?.TransactionID,
    tx.response?.content?.transactions?.transactionId,
    tx.response?.content?.transactions?.transaction_id,
    tx.response?.content?.transactions?.id,
    tx.response?.purchaseResponse?.transactionId,
    tx.response?.purchaseResponse?.transaction_id,
    tx.response?.purchaseResponse?.content?.transactionId,
    tx.response?.purchaseResponse?.content?.transaction_id,
    tx.response?.purchaseResponse?.content?.transactions?.transactionId,
    tx.response?.purchaseResponse?.content?.transactions?.transaction_id,
    tx.response?.requery?.transactionId,
    tx.response?.requery?.transaction_id,
    tx.response?.requery?.content?.transactionId,
    tx.response?.requery?.content?.transaction_id,
    tx.response?.requery?.content?.transactions?.transactionId,
    tx.response?.requeryResponse?.transactionId,
    tx.response?.requeryResponse?.transaction_id,
    tx.response?.requeryResponse?.content?.transactionId,
    tx.response?.requeryResponse?.content?.transaction_id,
    tx.response?.requeryResponse?.content?.transactions?.transactionId,
    tx.response?.requeryResponse?.content?.transactions?.transaction_id,
  ])
}

function extractReceiptNumber(tx: TransactionRow | null) {
  if (!tx) return ''

  return firstString([
    tx.response?.receiptNumber,
    tx.response?.receipt_number,
    tx.response?.receiptNo,
    tx.response?.receipt_no,
    tx.response?.content?.receiptNumber,
    tx.response?.content?.receipt_number,
    tx.response?.content?.receiptNo,
    tx.response?.content?.receipt_no,
    tx.response?.purchaseResponse?.receiptNumber,
    tx.response?.purchaseResponse?.receipt_number,
    tx.response?.purchaseResponse?.content?.receiptNumber,
    tx.response?.purchaseResponse?.content?.receipt_number,
    tx.response?.requery?.receiptNumber,
    tx.response?.requery?.receipt_number,
    tx.response?.requeryResponse?.receiptNumber,
    tx.response?.requeryResponse?.receipt_number,
    tx.response?.requeryResponse?.content?.receiptNumber,
    tx.response?.requeryResponse?.content?.receipt_number,
  ])
}

function extractShowmaxVoucher(tx: TransactionRow | null) {
  if (!tx) return ''

  return firstString([
    tx.response?.voucherNumber,
    tx.response?.voucher_number,
    tx.response?.voucher,
    tx.response?.voucherNo,
    tx.response?.voucher_no,
    tx.response?.pin,
    tx.response?.serial,
    tx.response?.serialNumber,
    tx.response?.serial_number,
    tx.response?.token,
    tx.response?.code,
    tx.response?.extractedVoucherNumber,
    tx.response?.content?.voucherNumber,
    tx.response?.content?.voucher_number,
    tx.response?.content?.voucher,
    tx.response?.content?.voucherNo,
    tx.response?.content?.voucher_no,
    tx.response?.content?.pin,
    tx.response?.content?.serial,
    tx.response?.content?.serialNumber,
    tx.response?.content?.serial_number,
    tx.response?.content?.token,
    tx.response?.content?.code,
    tx.response?.content?.transactions?.voucherNumber,
    tx.response?.content?.transactions?.voucher_number,
    tx.response?.content?.transactions?.voucher,
    tx.response?.content?.transactions?.voucherNo,
    tx.response?.content?.transactions?.voucher_no,
    tx.response?.content?.transactions?.pin,
    tx.response?.content?.transactions?.serial,
    tx.response?.content?.transactions?.serialNumber,
    tx.response?.content?.transactions?.serial_number,
    tx.response?.content?.transactions?.token,
    tx.response?.content?.transactions?.code,
    tx.response?.purchaseResponse?.voucherNumber,
    tx.response?.purchaseResponse?.voucher_number,
    tx.response?.purchaseResponse?.voucher,
    tx.response?.purchaseResponse?.voucherNo,
    tx.response?.purchaseResponse?.voucher_no,
    tx.response?.purchaseResponse?.pin,
    tx.response?.purchaseResponse?.serial,
    tx.response?.purchaseResponse?.serialNumber,
    tx.response?.purchaseResponse?.serial_number,
    tx.response?.purchaseResponse?.token,
    tx.response?.purchaseResponse?.code,
    tx.response?.purchaseResponse?.content?.voucherNumber,
    tx.response?.purchaseResponse?.content?.voucher_number,
    tx.response?.purchaseResponse?.content?.voucher,
    tx.response?.purchaseResponse?.content?.voucherNo,
    tx.response?.purchaseResponse?.content?.voucher_no,
    tx.response?.purchaseResponse?.content?.pin,
    tx.response?.purchaseResponse?.content?.serial,
    tx.response?.purchaseResponse?.content?.serialNumber,
    tx.response?.purchaseResponse?.content?.serial_number,
    tx.response?.purchaseResponse?.content?.token,
    tx.response?.purchaseResponse?.content?.code,
    tx.response?.purchaseResponse?.content?.transactions?.voucherNumber,
    tx.response?.purchaseResponse?.content?.transactions?.voucher_number,
    tx.response?.purchaseResponse?.content?.transactions?.voucher,
    tx.response?.purchaseResponse?.content?.transactions?.voucherNo,
    tx.response?.purchaseResponse?.content?.transactions?.voucher_no,
    tx.response?.purchaseResponse?.content?.transactions?.pin,
    tx.response?.purchaseResponse?.content?.transactions?.serial,
    tx.response?.purchaseResponse?.content?.transactions?.serialNumber,
    tx.response?.purchaseResponse?.content?.transactions?.serial_number,
    tx.response?.purchaseResponse?.content?.transactions?.token,
    tx.response?.purchaseResponse?.content?.transactions?.code,
    tx.response?.requery?.voucherNumber,
    tx.response?.requery?.voucher_number,
    tx.response?.requery?.voucher,
    tx.response?.requery?.voucherNo,
    tx.response?.requery?.voucher_no,
    tx.response?.requery?.pin,
    tx.response?.requery?.serial,
    tx.response?.requery?.serialNumber,
    tx.response?.requery?.serial_number,
    tx.response?.requery?.token,
    tx.response?.requery?.code,
    tx.response?.requery?.content?.voucherNumber,
    tx.response?.requery?.content?.voucher_number,
    tx.response?.requery?.content?.voucher,
    tx.response?.requery?.content?.voucherNo,
    tx.response?.requery?.content?.voucher_no,
    tx.response?.requery?.content?.pin,
    tx.response?.requery?.content?.serial,
    tx.response?.requery?.content?.serialNumber,
    tx.response?.requery?.content?.serial_number,
    tx.response?.requery?.content?.token,
    tx.response?.requery?.content?.code,
    tx.response?.requery?.content?.transactions?.voucherNumber,
    tx.response?.requery?.content?.transactions?.voucher_number,
    tx.response?.requery?.content?.transactions?.voucher,
    tx.response?.requery?.content?.transactions?.voucherNo,
    tx.response?.requery?.content?.transactions?.voucher_no,
    tx.response?.requery?.content?.transactions?.pin,
    tx.response?.requery?.content?.transactions?.serial,
    tx.response?.requery?.content?.transactions?.serialNumber,
    tx.response?.requery?.content?.transactions?.serial_number,
    tx.response?.requery?.content?.transactions?.token,
    tx.response?.requery?.content?.transactions?.code,
    tx.response?.requeryResponse?.voucherNumber,
    tx.response?.requeryResponse?.voucher_number,
    tx.response?.requeryResponse?.voucher,
    tx.response?.requeryResponse?.voucherNo,
    tx.response?.requeryResponse?.voucher_no,
    tx.response?.requeryResponse?.pin,
    tx.response?.requeryResponse?.serial,
    tx.response?.requeryResponse?.serialNumber,
    tx.response?.requeryResponse?.serial_number,
    tx.response?.requeryResponse?.token,
    tx.response?.requeryResponse?.code,
    tx.response?.requeryResponse?.content?.voucherNumber,
    tx.response?.requeryResponse?.content?.voucher_number,
    tx.response?.requeryResponse?.content?.voucher,
    tx.response?.requeryResponse?.content?.voucherNo,
    tx.response?.requeryResponse?.content?.voucher_no,
    tx.response?.requeryResponse?.content?.pin,
    tx.response?.requeryResponse?.content?.serial,
    tx.response?.requeryResponse?.content?.serialNumber,
    tx.response?.requeryResponse?.content?.serial_number,
    tx.response?.requeryResponse?.content?.token,
    tx.response?.requeryResponse?.content?.code,
    tx.response?.requeryResponse?.content?.transactions?.voucherNumber,
    tx.response?.requeryResponse?.content?.transactions?.voucher_number,
    tx.response?.requeryResponse?.content?.transactions?.voucher,
    tx.response?.requeryResponse?.content?.transactions?.voucherNo,
    tx.response?.requeryResponse?.content?.transactions?.voucher_no,
    tx.response?.requeryResponse?.content?.transactions?.pin,
    tx.response?.requeryResponse?.content?.transactions?.serial,
    tx.response?.requeryResponse?.content?.transactions?.serialNumber,
    tx.response?.requeryResponse?.content?.transactions?.serial_number,
    tx.response?.requeryResponse?.content?.transactions?.token,
    tx.response?.requeryResponse?.content?.transactions?.code,
  ])
}

function getStatusClasses(status: string | null | undefined) {
  const normalized = safeString(status).toLowerCase()

  if (normalized === 'completed' || normalized === 'success' || normalized === 'successful') {
    return 'border border-emerald-500/20 bg-emerald-500/10 text-emerald-400'
  }

  if (normalized === 'pending') {
    return 'border border-yellow-500/20 bg-yellow-500/10 text-yellow-400'
  }

  if (normalized === 'failed') {
    return 'border border-red-500/20 bg-red-500/10 text-red-400'
  }

  return 'border border-slate-500/20 bg-slate-500/10 text-slate-300'
}

export default function HistoryPage() {
  const supabase = createClient()

  const [transactions, setTransactions] = useState<TransactionRow[]>([])
  const [selectedTransaction, setSelectedTransaction] = useState<TransactionRow | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | 'airtime' | 'data' | 'electricity' | 'cable' | 'showmax'>('all')
  const [copyMessage, setCopyMessage] = useState('')

  const selectedToken = useMemo(() => extractElectricityToken(selectedTransaction), [selectedTransaction])
  const selectedUnits = useMemo(() => extractUnits(selectedTransaction), [selectedTransaction])
  const selectedCustomerName = useMemo(() => extractCustomerName(selectedTransaction), [selectedTransaction])
  const selectedMeterNumber = useMemo(() => extractMeterNumber(selectedTransaction), [selectedTransaction])
  const selectedPhone = useMemo(() => extractPhone(selectedTransaction), [selectedTransaction])
  const selectedEmail = useMemo(() => extractEmail(selectedTransaction), [selectedTransaction])
  const selectedMeterType = useMemo(() => extractMeterType(selectedTransaction), [selectedTransaction])
  const selectedAddress = useMemo(() => extractAddress(selectedTransaction), [selectedTransaction])
  const selectedServiceBand = useMemo(() => extractServiceBand(selectedTransaction), [selectedTransaction])
  const selectedVariationCode = useMemo(() => extractVariationCode(selectedTransaction), [selectedTransaction])
  const selectedVtpassTransactionId = useMemo(
    () => extractVtpassTransactionId(selectedTransaction),
    [selectedTransaction]
  )
  const selectedReceiptNumber = useMemo(
    () => extractReceiptNumber(selectedTransaction),
    [selectedTransaction]
  )
  const selectedShowmaxVoucher = useMemo(
    () => extractShowmaxVoucher(selectedTransaction),
    [selectedTransaction]
  )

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
        extractVtpassTransactionId(tx),
        extractReceiptNumber(tx),
        extractShowmaxVoucher(tx),
        extractEmail(tx),
        extractVariationCode(tx),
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
    <div className="space-y-6 p-4 sm:p-6 md:p-8">
      <ServiceBackButton />

      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold text-white sm:text-3xl">History</h1>
        <p className="text-slate-400">
          View all transactions and open any item to see full details.
        </p>
      </div>

      <Card className="border-slate-800 bg-slate-900 text-white">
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
              placeholder="Search by provider, voucher, token, reference, VTpass Tx ID..."
              className="border-slate-700 bg-slate-800 text-white md:col-span-2"
            />

            <select
              value={filter}
              onChange={(e) =>
                setFilter(e.target.value as 'all' | 'airtime' | 'data' | 'electricity' | 'cable' | 'showmax')
              }
              className="w-full rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-white"
            >
              <option value="all">All services</option>
              <option value="airtime">Airtime</option>
              <option value="data">Data</option>
              <option value="electricity">Electricity</option>
              <option value="cable">Cable</option>
              <option value="showmax">Showmax</option>
            </select>
          </div>

          <div className="flex gap-3">
            <Button type="button" onClick={() => void loadTransactions()} className="bg-blue-600 hover:bg-blue-700">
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
                const providerTxId = extractVtpassTransactionId(tx)
                const showmaxVoucher = extractShowmaxVoucher(tx)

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
                          <span className="text-lg font-semibold text-white">{titleCase(tx.service_type)}</span>
                          <span className={`rounded-full px-2.5 py-1 text-xs ${getStatusClasses(tx.status)}`}>
                            {titleCase(tx.status)}
                          </span>
                        </div>

                        <p className="text-sm text-slate-300">
                          {titleCase(tx.provider)} {tx.recipient ? `• ${tx.recipient}` : ''}
                        </p>

                        {customerName ? <p className="text-xs text-slate-400">Name: {customerName}</p> : null}

                        {safeString(tx.service_type).toLowerCase() === 'electricity' && token ? (
                          <p className="text-xs text-emerald-400">Token: {token}</p>
                        ) : null}

                        {safeString(tx.service_type).toLowerCase() === 'showmax' && showmaxVoucher ? (
                          <p className="text-xs text-fuchsia-400">Voucher: {showmaxVoucher}</p>
                        ) : null}

                        {providerTxId ? (
                          <p className="text-xs text-cyan-400">VTpass Tx ID: {providerTxId}</p>
                        ) : null}

                        <p className="text-xs text-slate-500">{formatDate(tx.created_at)}</p>
                      </div>

                      <div className="space-y-1 text-left md:text-right">
                        <p className="text-lg font-bold text-emerald-400">{formatMoney(tx.amount)}</p>
                        <p className="text-xs text-slate-400">Ref: {tx.external_reference || '-'}</p>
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
                <h2 className="text-xl font-bold">{titleCase(selectedTransaction.service_type)} Details</h2>
                <p className="text-sm text-slate-400">{formatDate(selectedTransaction.created_at)}</p>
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
                  <p className="mt-1 font-semibold text-emerald-400">{formatMoney(selectedTransaction.amount)}</p>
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

                {selectedVtpassTransactionId ? (
                  <div className="rounded-xl border border-slate-800 bg-slate-900 p-4 sm:col-span-2">
                    <p className="text-xs uppercase text-slate-500">VTpass Transaction ID</p>
                    <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <p className="break-all font-semibold text-cyan-400">{selectedVtpassTransactionId}</p>
                      <Button
                        type="button"
                        onClick={() => void handleCopy(selectedVtpassTransactionId, 'VTpass transaction ID')}
                        className="bg-cyan-600 hover:bg-cyan-700"
                      >
                        Copy VTpass Tx ID
                      </Button>
                    </div>
                  </div>
                ) : null}

                {selectedReceiptNumber ? (
                  <div className="rounded-xl border border-slate-800 bg-slate-900 p-4 sm:col-span-2">
                    <p className="text-xs uppercase text-slate-500">Receipt Number</p>
                    <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <p className="break-all font-semibold">{selectedReceiptNumber}</p>
                      <Button
                        type="button"
                        onClick={() => void handleCopy(selectedReceiptNumber, 'Receipt number')}
                        className="bg-indigo-600 hover:bg-indigo-700"
                      >
                        Copy Receipt
                      </Button>
                    </div>
                  </div>
                ) : null}

                {safeString(selectedTransaction.service_type).toLowerCase() === 'showmax' && selectedShowmaxVoucher ? (
                  <div className="rounded-xl border border-fuchsia-500/20 bg-fuchsia-500/10 p-4 sm:col-span-2">
                    <p className="text-xs uppercase text-fuchsia-300">Showmax Voucher</p>
                    <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <p className="break-all font-semibold text-fuchsia-300">{selectedShowmaxVoucher}</p>
                      <Button
                        type="button"
                        onClick={() => void handleCopy(selectedShowmaxVoucher, 'Showmax voucher')}
                        className="bg-fuchsia-600 hover:bg-fuchsia-700"
                      >
                        Copy Voucher
                      </Button>
                    </div>
                  </div>
                ) : null}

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

                {selectedEmail ? (
                  <div className="rounded-xl border border-slate-800 bg-slate-900 p-4 sm:col-span-2">
                    <p className="text-xs uppercase text-slate-500">Email</p>
                    <p className="mt-1 break-all font-semibold">{selectedEmail}</p>
                  </div>
                ) : null}

                {selectedVariationCode ? (
                  <div className="rounded-xl border border-slate-800 bg-slate-900 p-4 sm:col-span-2">
                    <p className="text-xs uppercase text-slate-500">Variation Code</p>
                    <p className="mt-1 break-all font-semibold">{selectedVariationCode}</p>
                  </div>
                ) : null}

                {selectedMeterType ? (
                  <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
                    <p className="text-xs uppercase text-slate-500">Meter Type</p>
                    <p className="mt-1 font-semibold">{titleCase(selectedMeterType)}</p>
                  </div>
                ) : null}

                {selectedServiceBand ? (
                  <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
                    <p className="text-xs uppercase text-slate-500">Service Band</p>
                    <p className="mt-1 font-semibold">{selectedServiceBand}</p>
                  </div>
                ) : null}

                {selectedAddress ? (
                  <div className="rounded-xl border border-slate-800 bg-slate-900 p-4 sm:col-span-2">
                    <p className="text-xs uppercase text-slate-500">Address</p>
                    <p className="mt-1 font-semibold">{selectedAddress}</p>
                  </div>
                ) : null}
              </div>

              {safeString(selectedTransaction.service_type).toLowerCase() === 'electricity' ? (
                <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-4">
                  <p className="text-xs uppercase tracking-wide text-emerald-300">Electricity Token</p>

                  {selectedToken ? (
                    <>
                      <div className="mt-2 rounded-xl border border-emerald-500/20 bg-slate-950 p-4">
                        <p className="break-all text-lg font-bold text-emerald-400">{selectedToken}</p>
                        {selectedUnits ? <p className="mt-2 text-sm text-slate-300">Units: {selectedUnits}</p> : null}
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
                    </div>
                  )}
                </div>
              ) : null}

              {safeString(selectedTransaction.service_type).toLowerCase() === 'showmax' ? (
                <div className="rounded-2xl border border-fuchsia-500/20 bg-fuchsia-500/10 p-4">
                  <p className="text-xs uppercase tracking-wide text-fuchsia-300">Showmax Voucher</p>

                  {selectedShowmaxVoucher ? (
                    <>
                      <div className="mt-2 rounded-xl border border-fuchsia-500/20 bg-slate-950 p-4">
                        <p className="break-all text-lg font-bold text-fuchsia-300">{selectedShowmaxVoucher}</p>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-3">
                        <Button
                          type="button"
                          onClick={() => void handleCopy(selectedShowmaxVoucher, 'Showmax voucher')}
                          className="bg-fuchsia-600 hover:bg-fuchsia-700"
                        >
                          Copy Voucher
                        </Button>

                        {selectedPhone ? (
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => void handleCopy(selectedPhone, 'Phone')}
                            className="border-slate-700 bg-slate-900 text-white hover:bg-slate-800"
                          >
                            Copy Phone
                          </Button>
                        ) : null}
                      </div>
                    </>
                  ) : (
                    <div className="mt-2 rounded-xl border border-yellow-500/20 bg-yellow-500/10 p-4 text-sm text-yellow-300">
                      No voucher field was found in this Showmax transaction record yet. Open the raw response below to inspect the provider payload.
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