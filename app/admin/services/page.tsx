'use client'

import { useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { MANAGED_SERVICES, getManagedServiceMeta, type ManagedServiceStatus } from '@/lib/services/catalog'

type ServiceRow = {
  id: string
  service_name: string
  status: ManagedServiceStatus
  api_endpoint: string | null
  reason: string | null
  created_at: string
  updated_at: string
}

const STATUS_STYLES: Record<ManagedServiceStatus, string> = {
  active: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  maintenance: 'border-yellow-500/30 bg-yellow-500/10 text-yellow-300',
  disabled: 'border-red-500/30 bg-red-500/10 text-red-300',
}

export default function ServicesPage() {
  const [services, setServices] = useState<ServiceRow[]>([])
  const [loading, setLoading] = useState(true)
  const [savingName, setSavingName] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [selectedService, setSelectedService] = useState<ServiceRow | null>(null)

  useEffect(() => {
    void syncAndFetchServices()
  }, [])

  async function getAccessToken() {
    const supabase = createClient()
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession()

    if (error || !session?.access_token) {
      throw new Error('Not authenticated')
    }

    return session.access_token
  }

  async function syncAndFetchServices() {
    try {
      setLoading(true)
      setMessage('')
      const token = await getAccessToken()

      await fetch('/api/admin/services/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      })

      const supabase = createClient()
      const { data, error } = await supabase.from('service_status').select('*').order('service_name')

      if (error) throw error
      setServices((data as ServiceRow[]) || [])
    } catch (error) {
      console.error('[admin services] failed to fetch services', error)
      setMessage(error instanceof Error ? error.message : 'Failed to load services')
    } finally {
      setLoading(false)
    }
  }

  async function updateService(service: ServiceRow, status: ManagedServiceStatus, reason?: string) {
    try {
      setSavingName(service.service_name)
      setMessage('')
      const token = await getAccessToken()

      const response = await fetch('/api/admin/services/update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          serviceId: service.id,
          serviceName: service.service_name,
          status,
          apiEndpoint: service.api_endpoint,
          reason: reason ?? service.reason ?? '',
        }),
      })

      const payload = await response.json()
      if (!response.ok) {
        throw new Error(payload?.error || 'Failed to update service')
      }

      await syncAndFetchServices()
      setMessage(`${getManagedServiceMeta(service.service_name)?.label || service.service_name} updated successfully.`)
    } catch (error) {
      console.error('[admin services] update failed', error)
      setMessage(error instanceof Error ? error.message : 'Failed to update service')
    } finally {
      setSavingName(null)
    }
  }

  const groupedServices = useMemo(() => {
    const groupMap = new Map<string, ServiceRow[]>()

    for (const service of services) {
      const category = getManagedServiceMeta(service.service_name)?.category || 'Other'
      const existing = groupMap.get(category) || []
      existing.push(service)
      groupMap.set(category, existing)
    }

    for (const managed of MANAGED_SERVICES) {
      if (services.some((service) => service.service_name === managed.service_name)) continue
      const existing = groupMap.get(managed.category) || []
      existing.push({
        id: managed.service_name,
        service_name: managed.service_name,
        status: 'active',
        api_endpoint: null,
        reason: managed.description,
        created_at: '',
        updated_at: '',
      })
      groupMap.set(managed.category, existing)
    }

    return Array.from(groupMap.entries())
  }, [services])

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Service Management</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Toggle any user service to active, maintenance, or disabled.
          </p>
        </div>
        <button
          onClick={() => void syncAndFetchServices()}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Refresh Services
        </button>
      </div>

      {message ? (
        <div className="rounded-lg border border-border bg-card px-4 py-3 text-sm text-foreground">{message}</div>
      ) : null}

      {loading ? (
        <div className="rounded-lg border border-border bg-card p-6 text-center text-muted-foreground">Loading services...</div>
      ) : (
        <div className="space-y-8">
          {groupedServices.map(([category, rows]) => (
            <section key={category} className="space-y-4">
              <div>
                <h2 className="text-xl font-semibold text-foreground">{category}</h2>
                <p className="text-sm text-muted-foreground">Manage service availability for {category.toLowerCase()}.</p>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {rows.map((service) => {
                  const meta = getManagedServiceMeta(service.service_name)
                  const isSaving = savingName === service.service_name

                  return (
                    <div key={service.service_name} className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                      <div className="mb-4 flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-lg font-semibold text-foreground">
                            {meta?.label || service.service_name.replace(/_/g, ' ')}
                          </h3>
                          <p className="mt-1 text-sm text-muted-foreground">
                            {meta?.description || service.reason || 'Manage this service status from here.'}
                          </p>
                          {meta?.dashboardHref ? (
                            <p className="mt-2 text-xs text-muted-foreground">Page: {meta.dashboardHref}</p>
                          ) : null}
                        </div>

                        <span className={`rounded-full border px-3 py-1 text-xs font-semibold uppercase ${STATUS_STYLES[service.status]}`}>
                          {service.status}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        {(['active', 'maintenance', 'disabled'] as ManagedServiceStatus[]).map((status) => (
                          <button
                            key={status}
                            onClick={() => void updateService(service, status)}
                            disabled={isSaving}
                            className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                              service.status === status
                                ? 'bg-primary text-primary-foreground'
                                : 'border border-border bg-background text-foreground hover:bg-muted'
                            } disabled:opacity-50`}
                          >
                            {status === 'active' ? 'Active' : status === 'maintenance' ? 'Maintenance' : 'Disable'}
                          </button>
                        ))}
                      </div>

                      <div className="mt-4 flex items-center gap-3">
                        <button
                          onClick={() => setSelectedService(service)}
                          className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted"
                        >
                          Edit Reason
                        </button>
                        {isSaving ? <span className="text-xs text-muted-foreground">Saving...</span> : null}
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {selectedService ? (
        <EditReasonModal
          service={selectedService}
          onClose={() => setSelectedService(null)}
          onSave={async (reason) => {
            await updateService(selectedService, selectedService.status, reason)
            setSelectedService(null)
          }}
        />
      ) : null}
    </div>
  )
}

function EditReasonModal({
  service,
  onClose,
  onSave,
}: {
  service: ServiceRow
  onClose: () => void
  onSave: (reason: string) => Promise<void>
}) {
  const [reason, setReason] = useState(service.reason || '')
  const [saving, setSaving] = useState(false)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-border bg-background p-6 shadow-xl">
        <h2 className="text-xl font-bold text-foreground">Edit Service Reason</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Add the message users should see when this service is in maintenance or disabled.
        </p>

        <textarea
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          rows={5}
          className="mt-4 w-full rounded-xl border border-border bg-background px-3 py-3 text-sm text-foreground"
          placeholder="Example: Airtime is paused for provider migration tonight."
        />

        <div className="mt-6 flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted"
          >
            Cancel
          </button>
          <button
            onClick={async () => {
              try {
                setSaving(true)
                await onSave(reason)
              } finally {
                setSaving(false)
              }
            }}
            disabled={saving}
            className="flex-1 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Reason'}
          </button>
        </div>
      </div>
    </div>
  )
}
