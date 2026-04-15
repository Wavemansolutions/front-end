'use client'

import { useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type AdminSettingRow = {
  id?: string
  key: string
  value: {
    usd_to_ngn?: number
  }
  updated_at?: string
}

type PricingRow = {
  id?: string
  service_type: string
  markup_type: 'flat' | 'percent'
  markup_value: number
  is_active: boolean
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
  const [savingRate, setSavingRate] = useState(false)
  const [savingPricing, setSavingPricing] = useState(false)

  const [giftcardRateRow, setGiftcardRateRow] = useState<AdminSettingRow | null>(null)
  const [giftcardRate, setGiftcardRate] = useState('1600')

  const [giftcardPricing, setGiftcardPricing] = useState<PricingRow | null>(null)
  const [recentOrders, setRecentOrders] = useState<GiftcardOrder[]>([])

  useEffect(() => {
    void bootstrap()
  }, [])

  const bootstrap = async () => {
    try {
      setLoading(true)
      setMessage('')
      await Promise.all([loadGiftcardRate(), loadGiftcardPricing(), loadRecentOrders()])
    } catch (error: any) {
      setMessage(error.message || 'Failed to load giftcard admin panel')
    } finally {
      setLoading(false)
    }
  }

  const loadGiftcardRate = async () => {
    const { data, error } = await supabase
      .from('admin_settings')
      .select('*')
      .eq('key', 'giftcard_rate')
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (error) throw new Error(error.message)

    if (data) {
      const row = data as AdminSettingRow
      const usdToNgn = Number(row?.value?.usd_to_ngn ?? 1600)

      setGiftcardRateRow(row)
      setGiftcardRate(String(usdToNgn))
    } else {
      setGiftcardRateRow(null)
      setGiftcardRate('1600')
    }
  }

  const loadGiftcardPricing = async () => {
    const { data, error } = await supabase
      .from('service_pricing')
      .select('*')
      .eq('service_type', 'giftcard')
      .maybeSingle()

    if (error) throw new Error(error.message)

    if (data) {
      setGiftcardPricing(data as PricingRow)
    } else {
      setGiftcardPricing({
        id: '',
        service_type: 'giftcard',
        markup_type: 'flat',
        markup_value: 0,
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

  const saveGiftcardRate = async () => {
    try {
      setSavingRate(true)
      setMessage('')

      const numericRate = Number(giftcardRate)

      if (!Number.isFinite(numericRate) || numericRate <= 0) {
        throw new Error('Enter a valid 1 USD gift card rate in naira')
      }

      const payload = {
        key: 'giftcard_rate',
        value: { usd_to_ngn: numericRate },
        updated_at: new Date().toISOString(),
      }

      const { data, error } = await supabase
        .from('admin_settings')
        .upsert(payload, { onConflict: 'key' })
        .select('*')
        .single()

      if (error) throw new Error(error.message)

      const savedRow = data as AdminSettingRow

      setGiftcardRateRow(savedRow)
      setGiftcardRate(String(savedRow?.value?.usd_to_ngn ?? numericRate))
      setMessage('Gift card dollar rate saved successfully.')
    } catch (error: any) {
      setMessage(error.message || 'Failed to save gift card rate')
    } finally {
      setSavingRate(false)
    }
  }

  const saveGiftcardPricing = async () => {
    try {
      setSavingPricing(true)
      setMessage('')

      if (!giftcardPricing) throw new Error('Giftcard pricing row not loaded')

      const payload = {
        service_type: 'giftcard',
        markup_type: giftcardPricing.markup_type,
        markup_value: Number(giftcardPricing.markup_value || 0),
        is_active: giftcardPricing.is_active,
        updated_at: new Date().toISOString(),
      }

      const { data, error } = await supabase
        .from('service_pricing')
        .upsert(payload, { onConflict: 'service_type' })
        .select('*')
        .single()

      if (error) throw new Error(error.message)

      setGiftcardPricing(data as PricingRow)
      setMessage('Giftcard markup saved successfully.')
    } catch (error: any) {
      setMessage(error.message || 'Failed to save giftcard pricing')
    } finally {
      setSavingPricing(false)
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

  const currentRate = Number(giftcardRate || giftcardRateRow?.value?.usd_to_ngn || 1600)

  const markupPreview = useMemo(() => {
    if (!giftcardPricing?.is_active || !giftcardPricing.markup_value) {
      return 0
    }

    if (giftcardPricing.markup_type === 'percent') {
      return Math.round((2 * currentRate * giftcardPricing.markup_value) / 100)
    }

    return Number(giftcardPricing.markup_value || 0)
  }, [currentRate, giftcardPricing])

  if (loading) {
    return <div className="text-muted-foreground">Loading giftcard admin...</div>
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Giftcard Admin Panel</h1>
        <p className="text-muted-foreground mt-2">
          Set the naira price for 1 USD gift card value and optional markup charged to users.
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
          subtitle="1 USD gift card value"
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

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="space-y-4 rounded-lg border border-border bg-card p-6">
          <div>
            <h2 className="text-xl font-bold text-foreground">Gift Card Dollar Rate</h2>
            <p className="text-sm text-muted-foreground">
              Example: set 1450 here and a $2 card will charge ₦2,900 before markup.
            </p>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-foreground">1 USD = ? NGN</label>
            <input
              type="number"
              min="1"
              step="1"
              value={giftcardRate}
              onChange={(e) => setGiftcardRate(e.target.value)}
              className="w-full rounded border border-border bg-background px-3 py-2 text-foreground"
            />
          </div>

          <div className="rounded-lg border border-border bg-background p-4 text-sm text-foreground">
            <div className="flex items-center justify-between gap-4">
              <span>$1 gift card</span>
              <strong>{formatNaira(currentRate)}</strong>
            </div>
            <div className="mt-2 flex items-center justify-between gap-4">
              <span>$2 gift card</span>
              <strong>{formatNaira(currentRate * 2)}</strong>
            </div>
            {markupPreview > 0 ? (
              <div className="mt-2 text-xs text-muted-foreground">
                With current markup, a $2 card adds about {formatNaira(markupPreview)} extra.
              </div>
            ) : null}
          </div>

          <button
            type="button"
            onClick={saveGiftcardRate}
            disabled={savingRate}
            className="rounded bg-primary px-4 py-2 text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            {savingRate ? 'Saving...' : 'Save Rate'}
          </button>
        </section>

        <section className="space-y-4 rounded-lg border border-border bg-card p-6">
          <div>
            <h2 className="text-xl font-bold text-foreground">Giftcard Markup</h2>
            <p className="text-sm text-muted-foreground">
              Optional extra charge added on top of the base naira total.
            </p>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-foreground">Markup Type</label>
            <select
              value={giftcardPricing?.markup_type || 'flat'}
              onChange={(e) =>
                setGiftcardPricing((prev) =>
                  prev ? { ...prev, markup_type: e.target.value as 'flat' | 'percent' } : prev
                )
              }
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-foreground"
            >
              <option value="flat">Flat</option>
              <option value="percent">Percent</option>
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-foreground">Markup Value</label>
            <input
              type="number"
              value={giftcardPricing?.markup_value ?? 0}
              onChange={(e) =>
                setGiftcardPricing((prev) =>
                  prev ? { ...prev, markup_value: Number(e.target.value) } : prev
                )
              }
              className="w-full rounded border border-border bg-background px-3 py-2 text-foreground"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-foreground">Status</label>
            <select
              value={giftcardPricing?.is_active ? 'active' : 'inactive'}
              onChange={(e) =>
                setGiftcardPricing((prev) =>
                  prev ? { ...prev, is_active: e.target.value === 'active' } : prev
                )
              }
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-foreground"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          <button
            type="button"
            onClick={saveGiftcardPricing}
            disabled={savingPricing}
            className="rounded bg-primary px-4 py-2 text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            {savingPricing ? 'Saving...' : 'Save Giftcard Pricing'}
          </button>
        </section>
      </div>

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