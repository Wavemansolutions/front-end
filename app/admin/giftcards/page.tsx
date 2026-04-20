'use client'

import { useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type GiftcardFormulaRow = {
  id?: string
  key: string
  value: {
    usd_to_ngn?: number
    service_fee_usd?: number
    sms_fee_usd?: number
    profit_margin_usd?: number
    flat_extra_ngn?: number
    is_active?: boolean
  }
  updated_at?: string
}

type GiftcardOrder = {
  id: string
  provider: string | null
  recipient: string | null
  amount: number
  status: string
  external_reference: string | null
  created_at: string
}

function formatNaira(value: number) {
  return `₦${Number(value || 0).toLocaleString()}`
}

export default function GiftcardsAdminPage() {
  const supabase = createClient()

  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [savingFormula, setSavingFormula] = useState(false)

  const [formulaRow, setFormulaRow] = useState<GiftcardFormulaRow | null>(null)
  const [formula, setFormula] = useState({
    usd_to_ngn: '1600',
    service_fee_usd: '1',
    sms_fee_usd: '0.9',
    profit_margin_usd: '0',
    flat_extra_ngn: '0',
    is_active: true,
  })

  const [recentOrders, setRecentOrders] = useState<GiftcardOrder[]>([])

  useEffect(() => {
    void bootstrap()
  }, [])

  const bootstrap = async () => {
    try {
      setLoading(true)
      setMessage('')
      await Promise.all([loadGiftcardFormula(), loadRecentOrders()])
    } catch (error: any) {
      setMessage(error.message || 'Failed to load giftcard admin panel')
    } finally {
      setLoading(false)
    }
  }

  const loadGiftcardFormula = async () => {
    const { data, error } = await supabase
      .from('admin_settings')
      .select('*')
      .eq('key', 'giftcard_formula')
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (error) throw new Error(error.message)

    if (data) {
      const row = data as GiftcardFormulaRow
      const value = row.value || {}

      setFormulaRow(row)
      setFormula({
        usd_to_ngn: String(Number(value.usd_to_ngn ?? 1600)),
        service_fee_usd: String(Number(value.service_fee_usd ?? 1)),
        sms_fee_usd: String(Number(value.sms_fee_usd ?? 0.9)),
        profit_margin_usd: String(Number(value.profit_margin_usd ?? 0)),
        flat_extra_ngn: String(Number(value.flat_extra_ngn ?? 0)),
        is_active: Boolean(value.is_active ?? true),
      })
    } else {
      setFormulaRow(null)
      setFormula({
        usd_to_ngn: '1600',
        service_fee_usd: '1',
        sms_fee_usd: '0.9',
        profit_margin_usd: '0',
        flat_extra_ngn: '0',
        is_active: true,
      })
    }
  }

  const loadRecentOrders = async () => {
    const { data, error } = await supabase
      .from('service_transactions')
      .select('id, provider, recipient, amount, status, external_reference, created_at')
      .eq('service_type', 'giftcard')
      .order('created_at', { ascending: false })
      .limit(20)

    if (error) throw new Error(error.message)

    setRecentOrders((data || []) as GiftcardOrder[])
  }

  const saveGiftcardFormula = async () => {
    try {
      setSavingFormula(true)
      setMessage('')

      const usd_to_ngn = Number(formula.usd_to_ngn)
      const service_fee_usd = Number(formula.service_fee_usd)
      const sms_fee_usd = Number(formula.sms_fee_usd)
      const profit_margin_usd = Number(formula.profit_margin_usd)
      const flat_extra_ngn = Number(formula.flat_extra_ngn)

      if (!Number.isFinite(usd_to_ngn) || usd_to_ngn <= 0) {
        throw new Error('Enter a valid USD to NGN rate')
      }

      if (!Number.isFinite(service_fee_usd) || service_fee_usd < 0) {
        throw new Error('Enter a valid service fee in USD')
      }

      if (!Number.isFinite(sms_fee_usd) || sms_fee_usd < 0) {
        throw new Error('Enter a valid SMS fee in USD')
      }

      if (!Number.isFinite(profit_margin_usd) || profit_margin_usd < 0) {
        throw new Error('Enter a valid profit margin in USD')
      }

      if (!Number.isFinite(flat_extra_ngn) || flat_extra_ngn < 0) {
        throw new Error('Enter a valid flat extra charge in naira')
      }

      const payload = {
        key: 'giftcard_formula',
        value: {
          usd_to_ngn,
          service_fee_usd,
          sms_fee_usd,
          profit_margin_usd,
          flat_extra_ngn,
          is_active: formula.is_active,
        },
        updated_at: new Date().toISOString(),
      }

      const { data, error } = await supabase
        .from('admin_settings')
        .upsert(payload, { onConflict: 'key' })
        .select('*')
        .single()

      if (error) throw new Error(error.message)

      setFormulaRow(data as GiftcardFormulaRow)
      setMessage('Gift card pricing formula saved successfully.')
    } catch (error: any) {
      setMessage(error.message || 'Failed to save gift card formula')
    } finally {
      setSavingFormula(false)
    }
  }

  const totalSuccessfulGiftcardVolume = useMemo(() => {
    return recentOrders
      .filter((item) => item.status === 'completed' || item.status === 'success')
      .reduce((sum, item) => sum + Number(item.amount || 0), 0)
  }, [recentOrders])

  const successfulCount = useMemo(() => {
    return recentOrders.filter((item) => item.status === 'completed' || item.status === 'success').length
  }, [recentOrders])

  const currentRate = Number(formula.usd_to_ngn || 1600)
  const serviceFeeUsd = Number(formula.service_fee_usd || 0)
  const smsFeeUsd = Number(formula.sms_fee_usd || 0)
  const profitMarginUsd = Number(formula.profit_margin_usd || 0)
  const flatExtraNgn = Number(formula.flat_extra_ngn || 0)

  const previewOneDollar = ((1 + serviceFeeUsd + smsFeeUsd + profitMarginUsd) * currentRate) + flatExtraNgn
  const previewTwoDollar = ((2 + serviceFeeUsd + smsFeeUsd + profitMarginUsd) * currentRate) + flatExtraNgn

  if (loading) {
    return <div className="text-muted-foreground">Loading giftcard admin...</div>
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Giftcard Admin Panel</h1>
        <p className="mt-2 text-muted-foreground">
          Admin controls the gift card price formula. Users only see the final amount.
        </p>
      </div>

      {message ? (
        <div className="rounded-lg border border-border bg-card px-4 py-3 text-sm text-foreground">
          {message}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SummaryCard
          title="Current USD Rate"
          value={formatNaira(currentRate)}
          subtitle="Admin-set rate per 1 USD"
        />
        <SummaryCard
          title="Successful Orders"
          value={successfulCount.toLocaleString()}
          subtitle="Recent successful giftcard orders"
        />
        <SummaryCard
          title="Giftcard Volume"
          value={formatNaira(totalSuccessfulGiftcardVolume)}
          subtitle="Recent successful giftcard volume"
        />
      </div>

      <section className="space-y-4 rounded-lg border border-border bg-card p-6">
        <div>
          <h2 className="text-xl font-bold text-foreground">Gift Card Formula</h2>
          <p className="text-sm text-muted-foreground">
            Formula: (Card Value + Service Fee + SMS Fee + Profit Margin) × Rate + Flat Extra NGN
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium text-foreground">USD to NGN Rate</label>
            <input
              type="number"
              min="1"
              step="1"
              value={formula.usd_to_ngn}
              onChange={(e) => setFormula((prev) => ({ ...prev, usd_to_ngn: e.target.value }))}
              className="w-full rounded border border-border bg-background px-3 py-2 text-foreground"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-foreground">Service Fee (USD)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={formula.service_fee_usd}
              onChange={(e) => setFormula((prev) => ({ ...prev, service_fee_usd: e.target.value }))}
              className="w-full rounded border border-border bg-background px-3 py-2 text-foreground"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-foreground">SMS Fee (USD)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={formula.sms_fee_usd}
              onChange={(e) => setFormula((prev) => ({ ...prev, sms_fee_usd: e.target.value }))}
              className="w-full rounded border border-border bg-background px-3 py-2 text-foreground"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-foreground">Profit Margin (USD)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={formula.profit_margin_usd}
              onChange={(e) => setFormula((prev) => ({ ...prev, profit_margin_usd: e.target.value }))}
              className="w-full rounded border border-border bg-background px-3 py-2 text-foreground"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-foreground">Flat Extra Charge (NGN)</label>
            <input
              type="number"
              min="0"
              step="1"
              value={formula.flat_extra_ngn}
              onChange={(e) => setFormula((prev) => ({ ...prev, flat_extra_ngn: e.target.value }))}
              className="w-full rounded border border-border bg-background px-3 py-2 text-foreground"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-foreground">Formula Status</label>
            <select
              value={formula.is_active ? 'active' : 'inactive'}
              onChange={(e) => setFormula((prev) => ({ ...prev, is_active: e.target.value === 'active' }))}
              className="w-full rounded border border-border bg-background px-3 py-2 text-foreground"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>

        <div className="space-y-2 rounded-lg border border-border bg-background p-4 text-sm text-foreground">
          <div className="flex items-center justify-between gap-4">
            <span>Preview for $1 card</span>
            <strong>{formatNaira(previewOneDollar)}</strong>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span>Preview for $2 card</span>
            <strong>{formatNaira(previewTwoDollar)}</strong>
          </div>
          <div className="pt-2 text-xs text-muted-foreground">
            Saved setting key: <span className="font-medium">giftcard_formula</span>
            {formulaRow?.updated_at ? ` • Last updated: ${new Date(formulaRow.updated_at).toLocaleString()}` : ''}
          </div>
        </div>

        <button
          type="button"
          onClick={saveGiftcardFormula}
          disabled={savingFormula}
          className="rounded bg-primary px-4 py-2 text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
        >
          {savingFormula ? 'Saving...' : 'Save Giftcard Formula'}
        </button>
      </section>

      <section className="rounded-lg border border-border bg-card p-6">
        <h2 className="mb-4 text-xl font-bold text-foreground">Recent Giftcard Orders</h2>

        {recentOrders.length === 0 ? (
          <div className="text-muted-foreground">No giftcard transactions found.</div>
        ) : (
          <div className="space-y-3">
            {recentOrders.map((item) => (
              <div key={item.id} className="rounded-lg border border-border bg-background p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="font-medium text-foreground">{item.provider || 'Giftcard Order'}</div>
                  <div
                    className={`rounded px-2 py-1 text-xs ${
                      item.status === 'completed' || item.status === 'success'
                        ? 'bg-green-600/20 text-green-600'
                        : item.status === 'pending'
                          ? 'bg-yellow-600/20 text-yellow-600'
                          : 'bg-red-600/20 text-red-600'
                    }`}
                  >
                    {item.status}
                  </div>
                </div>

                <div className="mt-2 text-sm text-muted-foreground">
                  Recipient: {item.recipient || 'N/A'}
                </div>
                <div className="text-sm text-foreground">
                  Amount: {formatNaira(Number(item.amount || 0))}
                </div>
                <div className="mt-1 text-xs text-muted-foreground">
                  Ref: {item.external_reference || 'N/A'}
                </div>
                <div className="mt-1 text-xs text-muted-foreground">
                  {new Date(item.created_at).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

function SummaryCard({
  title,
  value,
  subtitle,
}: {
  title: string
  value: string
  subtitle: string
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-6">
      <div className="text-sm text-muted-foreground">{title}</div>
      <div className="mt-2 text-2xl font-bold text-foreground">{value}</div>
      <div className="mt-1 text-xs text-muted-foreground">{subtitle}</div>
    </div>
  )
}