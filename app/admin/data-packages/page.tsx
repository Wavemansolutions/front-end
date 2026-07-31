'use client'

import { useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type ProviderOperator = {
  operatorId: number
  name: string
  localFixedAmounts?: number[]
  localFixedAmountsDescriptions?: Record<string, string>
}

type ProviderOperatorApiResponse = Partial<ProviderOperator> & {
  id?: number | string
  operatorId?: number | string
  key?: string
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
  id?: string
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
  api_price: number
  selling_price: number
  validity: string | null
  category: string | null
  is_active: boolean
  adminOverride: boolean
  providerPlanId: string
}

type GroupKey = 'mtn' | 'glo' | 'airtel' | 't2' | 'other'

const GROUP_ORDER: GroupKey[] = ['mtn', 'glo', 'airtel', 't2', 'other']

const GROUP_META: Record<GroupKey, { title: string; badge: string }> = {
  mtn: { title: 'MTN', badge: 'MTN Plans' },
  glo: { title: 'Glo', badge: 'Glo Plans' },
  airtel: { title: 'Airtel', badge: 'Airtel Plans' },
  t2: { title: 'T2', badge: 'T2 Plans' },
  other: { title: 'Other Networks', badge: 'Other Plans' },
}

function normalizeText(value: string) {
  return String(value || '').trim().toLowerCase()
}

function getOperatorGroup(name: string): GroupKey {
  const normalized = normalizeText(name)

  if (normalized.includes('mtn')) return 'mtn'
  if (normalized.includes('glo')) return 'glo'
  if (normalized.includes('airtel')) return 'airtel'
  if (normalized.includes('t2')) return 't2'

  return 'other'
}

function groupSortValue(group: GroupKey) {
  return GROUP_ORDER.indexOf(group)
}

function sortOperators(a: ProviderOperator, b: ProviderOperator) {
  const aGroup = getOperatorGroup(a.name)
  const bGroup = getOperatorGroup(b.name)

  if (aGroup !== bGroup) {
    return groupSortValue(aGroup) - groupSortValue(bGroup)
  }

  return normalizeText(a.name).localeCompare(normalizeText(b.name))
}

function currency(value: number) {
  return `₦${Number(value || 0).toLocaleString()}`
}

function groupRows(rows: AdminPlanRow[]) {
  const grouped: Record<GroupKey, AdminPlanRow[]> = {
    mtn: [],
    glo: [],
    airtel: [],
    t2: [],
    other: [],
  }

  for (const row of rows) {
    grouped[getOperatorGroup(row.operator_name)].push(row)
  }

  for (const key of Object.keys(grouped) as GroupKey[]) {
    grouped[key].sort((a, b) => {
      const operatorCompare = normalizeText(a.operator_name).localeCompare(normalizeText(b.operator_name))
      if (operatorCompare !== 0) return operatorCompare

      const amountCompare = Number(a.base_amount) - Number(b.base_amount)
      if (amountCompare !== 0) return amountCompare

      return normalizeText(a.plan_label).localeCompare(normalizeText(b.plan_label))
    })
  }

  return grouped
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
    void bootstrap()
  }, [])

  const getFreshAccessToken = async () => {
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession()

    if (error || !session?.access_token) {
      throw new Error('Your session has expired. Please log in again.')
    }

    localStorage.setItem('telecom_token', session.access_token)
    return session.access_token
  }

  const bootstrap = async () => {
    try {
      setLoading(true)
      setMessage('')

      if (!backendUrl) {
        throw new Error('NEXT_PUBLIC_BACKEND_URL is missing')
      }

      const token = await getFreshAccessToken()

      const operatorsRes = await fetch(`${backendUrl}/api/data/operators/NG`)
      const operatorsData = await operatorsRes.json()

      if (!operatorsRes.ok) {
        throw new Error(operatorsData?.error || 'Failed to load data operators')
      }

      const fetchedOperators: ProviderOperator[] = Array.isArray(operatorsData)
        ? (operatorsData as ProviderOperatorApiResponse[])
            .map((operator) => ({
              operatorId: Number(operator.operatorId ?? operator.id),
              name: String(operator.name || operator.key || '').trim(),
              localFixedAmounts: operator.localFixedAmounts,
              localFixedAmountsDescriptions: operator.localFixedAmountsDescriptions,
            }))
            .filter(
              (operator) =>
                Number.isFinite(operator.operatorId) &&
                operator.operatorId > 0 &&
                Boolean(operator.name)
            )
            .sort(sortOperators)
        : []

      setOperators(fetchedOperators)

      const overridesRes = await fetch(`${backendUrl}/api/admin/data-packages/overrides`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      const overridesPayload = await overridesRes.json()

      if (!overridesRes.ok) {
        throw new Error(overridesPayload?.error || 'Failed to load admin package overrides')
      }

      const overrides = (overridesPayload?.data || []) as DataPackageOverride[]

      const allPlanResults = await Promise.all(
        fetchedOperators.map(async (operator) => {
          const res = await fetch(`${backendUrl}/api/data/plans/${operator.operatorId}`)
          const data = await res.json()

          if (!res.ok) {
            console.error(`Failed to load plans for operator ${operator.operatorId}:`, data)
            return [] as AdminPlanRow[]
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

            const apiPrice = Number(plan.providerAmount ?? plan.amount ?? 0)
            const customerPrice = matchedOverride
              ? Number(matchedOverride.selling_price)
              : Number(plan.sellingAmount ?? plan.amount ?? plan.providerAmount ?? 0)

            return {
              id: `${operator.operatorId}-${plan.id}`,
              operator_id: Number(operator.operatorId),
              operator_name: operator.name,
              plan_label: plan.description,
              base_amount: apiPrice,
              api_price: apiPrice,
              selling_price: customerPrice,
              validity: plan.validity || matchedOverride?.validity || null,
              category: plan.category || matchedOverride?.category || null,
              is_active: matchedOverride ? Boolean(matchedOverride.is_active) : true,
              adminOverride: Boolean(matchedOverride || plan.adminOverride),
              providerPlanId: String(plan.id),
            } satisfies AdminPlanRow
          })
        })
      )

      const flatRows = allPlanResults.flat()

      setRows(flatRows)

      const nextPrices: Record<string, string> = {}
      const nextStatus: Record<string, boolean> = {}

      flatRows.forEach((row) => {
        nextPrices[row.id] = String(row.selling_price)
        nextStatus[row.id] = row.is_active
      })

      setEditedPrices(nextPrices)
      setEditedStatus(nextStatus)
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
        String(row.api_price).includes(q) ||
        String(row.selling_price).includes(q) ||
        (row.validity || '').toLowerCase().includes(q) ||
        (row.category || '').toLowerCase().includes(q)
      )
    })
  }, [rows, search])

  const groupedRows = useMemo(() => groupRows(filteredRows), [filteredRows])

  const savePlan = async (row: AdminPlanRow) => {
    try {
      setSavingId(row.id)
      setMessage('')

      if (!backendUrl) {
        throw new Error('NEXT_PUBLIC_BACKEND_URL is missing')
      }

      const sellingPrice = Number(editedPrices[row.id])

      if (Number.isNaN(sellingPrice) || sellingPrice < 0) {
        throw new Error('Enter a valid customer price')
      }

      const token = await getFreshAccessToken()

      const res = await fetch(`${backendUrl}/api/admin/data-packages/save`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          operator_id: row.operator_id,
          operator_name: row.operator_name,
          plan_label: row.plan_label,
          base_amount: Number(row.base_amount),
          selling_price: sellingPrice,
          validity: row.validity,
          category: row.category,
          is_active: Boolean(editedStatus[row.id]),
        }),
      })

      const payload = await res.json()

      if (!res.ok) {
        throw new Error(payload?.error || 'Failed to save package price')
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

      setMessage(`Saved customer price for ${row.operator_name} - ${row.plan_label}`)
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
          VTPass package prices are shown as API price. Admin can set the customer price that users will see.
        </p>
      </div>

      {message ? (
        <div className="rounded-lg border border-border bg-card px-4 py-3 text-sm text-foreground">
          {message}
        </div>
      ) : null}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <SummaryCard title="Operators" value={String(operators.length)} subtitle="Loaded from VTPass" />
        <SummaryCard title="Total Plans" value={String(totalPlans)} subtitle="Fetched from API" />
        <SummaryCard title="Active Plans" value={String(activePlans)} subtitle="Visible to users" />
        <SummaryCard title="Custom Prices" value={String(overridePlans)} subtitle="Admin-edited plans" />
      </div>

      <section className="border border-border rounded-lg p-6 bg-card space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-foreground">Edit Customer Prices</h2>
            <p className="text-sm text-muted-foreground">
              API price comes from VTPass. Customer price is the final amount shown on the user dashboard.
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
      </section>

      {GROUP_ORDER.filter((group) => groupedRows[group].length > 0).map((group) => {
        const plans = groupedRows[group]
        const meta = GROUP_META[group]

        return (
          <section key={group} className="border border-border rounded-lg p-6 bg-card space-y-4">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div>
                <h3 className="text-xl font-bold text-foreground">{meta.title}</h3>
                <p className="text-sm text-muted-foreground">
                  {plans.length} package{plans.length === 1 ? '' : 's'} loaded for {meta.title}
                </p>
              </div>

              <div className="rounded-full border border-border px-3 py-1 text-xs font-medium text-foreground bg-background">
                {meta.badge}
              </div>
            </div>

            <div className="space-y-3">
              {plans.map((row) => (
                <div key={row.id} className="rounded-lg border border-border bg-background p-4">
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-center">
                    <div className="xl:col-span-4">
                      <div className="font-semibold text-foreground">{row.operator_name}</div>
                      <div className="text-sm text-foreground mt-1">{row.plan_label}</div>
                      <div className="text-xs text-muted-foreground mt-1">
                        {row.validity ? `${row.validity}` : 'No validity set'}
                        {row.category ? ` • ${row.category}` : ''}
                      </div>
                    </div>

                    <div className="xl:col-span-2">
                      <label className="block text-xs text-muted-foreground mb-1">API Price</label>
                      <div className="w-full px-3 py-2 border border-border rounded text-foreground bg-muted">
                        {currency(row.api_price)}
                      </div>
                    </div>

                    <div className="xl:col-span-2">
                      <label className="block text-xs text-muted-foreground mb-1">Customer Price</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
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
                      <label className="block text-xs text-muted-foreground mb-1">Status</label>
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

                    <div className="xl:col-span-1">
                      <label className="block text-xs text-muted-foreground mb-1">Mode</label>
                      <div className="px-3 py-2 rounded border border-border text-sm text-foreground bg-muted text-center">
                        {row.adminOverride ? 'Custom' : 'Default'}
                      </div>
                    </div>

                    <div className="xl:col-span-1 flex items-end">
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
          </section>
        )
      })}

      {filteredRows.length === 0 ? (
        <section className="border border-border rounded-lg p-6 bg-card">
          <div className="text-muted-foreground">No data plans found.</div>
        </section>
      ) : null}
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