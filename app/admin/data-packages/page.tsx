'use client'

import { useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type ProviderOperator = {
  operatorId: number
  name: string
  localFixedAmounts?: number[]
  localFixedAmountsDescriptions?: Record<string, string>
}

type BackendPlan = {
  id: string
  providerAmount: number
  amount: number
  sellingAmount: number
  description: string
  validity?: string | null
  category?: string | null
  adminOverride?: boolean
}

type DataPackageOverride = {
  id: string
  operator_id: number
  operator_name: string | null
  plan_label: string
  base_amount: number
  selling_price: number
  validity: string | null
  category: string | null
  is_active: boolean
  created_at?: string
  updated_at?: string
}

type AdminPlanRow = {
  id: string
  operator_id: number
  operator_name: string
  plan_label: string
  base_amount: number
  selling_price: number
  validity: string | null
  category: string | null
  is_active: boolean
  adminOverride: boolean
}

const AIRTIME_NETWORK_ORDER = ['mtn', 'airtel', 'glo', '9mobile']

function normalizeText(value: string) {
  return String(value || '').trim().toLowerCase()
}

function sortOperators(a: ProviderOperator, b: ProviderOperator) {
  const aName = normalizeText(a.name)
  const bName = normalizeText(b.name)

  const aIndex = AIRTIME_NETWORK_ORDER.findIndex((x) => aName.includes(x))
  const bIndex = AIRTIME_NETWORK_ORDER.findIndex((x) => bName.includes(x))

  if (aIndex !== -1 && bIndex !== -1) return aIndex - bIndex
  if (aIndex !== -1) return -1
  if (bIndex !== -1) return 1

  return aName.localeCompare(bName)
}

export default function DataPackagesAdminPage() {
  const supabase = createClient()
  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL

  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [operators, setOperators] = useState<ProviderOperator[]>([])
  const [rows, setRows] = useState<AdminPlanRow[]>([])
  const [search, setSearch] = useState('')
  const [editedPrices, setEditedPrices] = useState<Record<string, string>>({})
  const [editedStatus, setEditedStatus] = useState<Record<string, boolean>>({})

  useEffect(() => {
    bootstrap()
  }, [])

  const bootstrap = async () => {
    try {
      setLoading(true)
      setMessage('')

      const operatorsRes = await fetch(`${backendUrl}/api/data/operators/NG`)
      const operatorsData = await operatorsRes.json()

      if (!operatorsRes.ok) {
        throw new Error(operatorsData?.error || 'Failed to load data operators')
      }

      const fetchedOperators: ProviderOperator[] = Array.isArray(operatorsData)
        ? operatorsData.sort(sortOperators)
        : []

      setOperators(fetchedOperators)

      const { data: overrideRows, error: overrideError } = await supabase
        .from('data_package_overrides')
        .select('*')
        .order('operator_name', { ascending: true })

      if (overrideError) {
        throw new Error(overrideError.message)
      }

      const overrides = (overrideRows || []) as DataPackageOverride[]

      const allPlanResults = await Promise.all(
        fetchedOperators.map(async (operator) => {
          const res = await fetch(`${backendUrl}/api/data/plans/${operator.operatorId}`)
          const data = await res.json()

          if (!res.ok) {
            console.error(`Failed to load plans for operator ${operator.operatorId}:`, data)
            return []
          }

          const plans: BackendPlan[] = Array.isArray(data.plans) ? data.plans : []

          return plans.map((plan) => {
            const matchedOverride =
              overrides.find(
                (item) =>
                  Number(item.operator_id) === Number(operator.operatorId) &&
                  normalizeText(item.plan_label) === normalizeText(plan.description)
              ) ||
              overrides.find(
                (item) =>
                  Number(item.operator_id) === Number(operator.operatorId) &&
                  Number(item.base_amount) === Number(plan.providerAmount)
              ) ||
              null

            return {
              id: `${operator.operatorId}-${plan.id}`,
              operator_id: Number(operator.operatorId),
              operator_name: operator.name,
              plan_label: plan.description,
              base_amount: Number(plan.providerAmount),
              selling_price: matchedOverride
                ? Number(matchedOverride.selling_price)
                : Number(plan.sellingAmount ?? plan.amount ?? plan.providerAmount),
              validity: plan.validity || matchedOverride?.validity || null,
              category: plan.category || matchedOverride?.category || null,
              is_active: matchedOverride ? Boolean(matchedOverride.is_active) : true,
              adminOverride: Boolean(matchedOverride || plan.adminOverride),
            } as AdminPlanRow
          })
        })
      )

      const flatRows = allPlanResults.flat()

      setRows(flatRows)

      const priceState: Record<string, string> = {}
      const statusState: Record<string, boolean> = {}

      flatRows.forEach((row) => {
        priceState[row.id] = String(row.selling_price)
        statusState[row.id] = row.is_active
      })

      setEditedPrices(priceState)
      setEditedStatus(statusState)
    } catch (error: any) {
      setMessage(error.message || 'Failed to load data package panel')
    } finally {
      setLoading(false)
    }
  }

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return rows

    return rows.filter((row) => {
      return (
        row.operator_name.toLowerCase().includes(q) ||
        row.plan_label.toLowerCase().includes(q) ||
        String(row.base_amount).includes(q) ||
        String(row.selling_price).includes(q) ||
        (row.validity || '').toLowerCase().includes(q) ||
        (row.category || '').toLowerCase().includes(q)
      )
    })
  }, [rows, search])

  const savePlan = async (row: AdminPlanRow) => {
    try {
      setSavingId(row.id)
      setMessage('')

      const sellingPrice = Number(editedPrices[row.id])

      if (Number.isNaN(sellingPrice) || sellingPrice < 0) {
        throw new Error('Enter a valid selling price')
      }

      const payload = {
        operator_id: row.operator_id,
        operator_name: row.operator_name,
        plan_label: row.plan_label,
        base_amount: Number(row.base_amount),
        selling_price: sellingPrice,
        validity: row.validity,
        category: row.category,
        is_active: Boolean(editedStatus[row.id]),
        updated_at: new Date().toISOString(),
      }

      const { error } = await supabase
        .from('data_package_overrides')
        .upsert(payload, { onConflict: 'operator_id,plan_label' })

      if (error) {
        throw new Error(error.message)
      }

      setRows((prev) =>
        prev.map((item) =>
          item.id === row.id
            ? {
                ...item,
                selling_price: sellingPrice,
                is_active: Boolean(editedStatus[row.id]),
                adminOverride: true,
              }
            : item
        )
      )

      setMessage(`Saved price for ${row.operator_name} - ${row.plan_label}`)
    } catch (error: any) {
      setMessage(error.message || 'Failed to save data package price')
    } finally {
      setSavingId(null)
    }
  }

  const totalPlans = rows.length
  const activePlans = rows.filter((x) => editedStatus[x.id] !== false).length
  const overridePlans = rows.filter((x) => x.adminOverride).length

  if (loading) {
    return <div className="text-muted-foreground">Loading data package panel...</div>
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Data Package Panel</h1>
        <p className="text-muted-foreground mt-2">
          All data plans shown on the user dashboard are listed here for admin price editing
        </p>
      </div>

      {message ? (
        <div className="rounded-lg border border-border bg-card px-4 py-3 text-sm text-foreground">
          {message}
        </div>
      ) : null}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <SummaryCard title="Operators" value={String(operators.length)} subtitle="Loaded from backend" />
        <SummaryCard title="Total Plans" value={String(totalPlans)} subtitle="Visible on user dashboard" />
        <SummaryCard title="Active Plans" value={String(activePlans)} subtitle="Currently enabled" />
        <SummaryCard title="Custom Prices" value={String(overridePlans)} subtitle="Saved admin overrides" />
      </div>

      <section className="border border-border rounded-lg p-6 bg-card space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-foreground">Edit Data Prices</h2>
            <p className="text-sm text-muted-foreground">
              This list mirrors available user dashboard plans
            </p>
          </div>

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search MTN, 1GB, daily, 1000..."
            className="w-full max-w-sm px-3 py-2 border border-border rounded text-foreground bg-background"
          />
        </div>

        {filteredRows.length === 0 ? (
          <div className="text-muted-foreground">No data plans found.</div>
        ) : (
          <div className="space-y-3">
            {filteredRows.map((row) => (
              <div
                key={row.id}
                className="rounded-lg border border-border bg-background p-4"
              >
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-center">
                  <div className="xl:col-span-4">
                    <div className="font-semibold text-foreground">
                      {row.operator_name}
                    </div>
                    <div className="text-sm text-foreground mt-1">
                      {row.plan_label}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      Base: ₦{Number(row.base_amount).toLocaleString()}
                      {row.validity ? ` • ${row.validity}` : ''}
                      {row.category ? ` • ${row.category}` : ''}
                    </div>
                  </div>

                  <div className="xl:col-span-2">
                    <label className="block text-xs text-muted-foreground mb-1">
                      Selling Price
                    </label>
                    <input
                      type="number"
                      value={editedPrices[row.id] ?? ''}
                      onChange={(e) =>
                        setEditedPrices((prev) => ({
                          ...prev,
                          [row.id]: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 border border-border rounded text-foreground bg-background"
                    />
                  </div>

                  <div className="xl:col-span-2">
                    <label className="block text-xs text-muted-foreground mb-1">
                      Status
                    </label>
                    <select
                      value={editedStatus[row.id] ? 'active' : 'inactive'}
                      onChange={(e) =>
                        setEditedStatus((prev) => ({
                          ...prev,
                          [row.id]: e.target.value === 'active',
                        }))
                      }
                      className="w-full rounded-md bg-background border border-border text-foreground px-3 py-2"
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </div>

                  <div className="xl:col-span-2">
                    <label className="block text-xs text-muted-foreground mb-1">
                      Override
                    </label>
                    <div className="px-3 py-2 rounded border border-border text-sm text-foreground bg-muted">
                      {row.adminOverride ? 'Custom' : 'Default'}
                    </div>
                  </div>

                  <div className="xl:col-span-2 flex items-end">
                    <button
                      onClick={() => savePlan(row)}
                      disabled={savingId === row.id}
                      className="w-full px-4 py-2 bg-primary text-primary-foreground rounded hover:bg-primary/90 disabled:opacity-50"
                    >
                      {savingId === row.id ? 'Saving...' : 'Save'}
                    </button>
                  </div>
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
    <div className="border border-border rounded-lg p-6 bg-card">
      <div className="text-sm text-muted-foreground">{title}</div>
      <div className="text-2xl font-bold text-foreground mt-2">{value}</div>
      <div className="text-xs text-muted-foreground mt-1">{subtitle}</div>
    </div>
  )
}