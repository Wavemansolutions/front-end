'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

interface Service {
  id: string
  service_name: string
  status: 'active' | 'maintenance' | 'disabled'
  api_endpoint: string | null
  reason: string | null
  created_at: string
  updated_at: string
}

export default function ServicesPage() {
  const [services, setServices] = useState<Service[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedService, setSelectedService] = useState<Service | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)

  useEffect(() => {
    void fetchServices()
  }, [])

  const fetchServices = async () => {
    try {
      setLoading(true)
      const supabase = createClient()

      const { data, error } = await supabase
        .from('service_status')
        .select('*')
        .order('service_name', { ascending: true })

      if (error) throw error
      setServices((data || []) as Service[])
    } catch (error) {
      console.error('Failed to fetch services:', error)
      alert(error instanceof Error ? error.message : 'Failed to fetch services')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <h1 className="text-3xl font-bold text-foreground">Service Management</h1>

        <button
          onClick={() => void fetchServices()}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="py-8 text-center text-muted-foreground">Loading services...</div>
      ) : services.length === 0 ? (
        <div className="py-8 text-center text-muted-foreground">No services found</div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => (
            <ServiceCard
              key={service.id}
              service={service}
              onEdit={() => {
                setSelectedService(service)
                setShowEditModal(true)
              }}
            />
          ))}
        </div>
      )}

      {showEditModal && selectedService && (
        <EditServiceModal
          service={selectedService}
          onClose={() => {
            setShowEditModal(false)
            setSelectedService(null)
          }}
          onSave={() => {
            setShowEditModal(false)
            setSelectedService(null)
            void fetchServices()
          }}
        />
      )}
    </div>
  )
}

function ServiceCard({
  service,
  onEdit,
}: {
  service: Service
  onEdit: () => void
}) {
  const statusColors = {
    active: 'bg-green-100 text-green-700',
    maintenance: 'bg-yellow-100 text-yellow-700',
    disabled: 'bg-red-100 text-red-700',
  }

  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="mb-3 flex items-start justify-between">
        <h3 className="font-semibold capitalize text-foreground">
          {service.service_name.replace(/_/g, ' ')}
        </h3>
        <span className={`rounded px-2 py-1 text-xs font-medium ${statusColors[service.status]}`}>
          {service.status.charAt(0).toUpperCase() + service.status.slice(1)}
        </span>
      </div>

      {service.api_endpoint ? (
        <div className="mb-3">
          <p className="text-xs text-muted-foreground">API Endpoint</p>
          <p className="truncate font-mono text-xs text-foreground">{service.api_endpoint}</p>
        </div>
      ) : null}

      {service.reason ? (
        <div className="mb-3">
          <p className="text-xs text-muted-foreground">Reason</p>
          <p className="text-xs text-foreground">{service.reason}</p>
        </div>
      ) : null}

      <button
        onClick={onEdit}
        className="w-full rounded bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
      >
        Edit Service
      </button>
    </div>
  )
}

function EditServiceModal({
  service,
  onClose,
  onSave,
}: {
  service: Service
  onClose: () => void
  onSave: () => void
}) {
  const [status, setStatus] = useState<'active' | 'maintenance' | 'disabled'>(service.status)
  const [apiEndpoint, setApiEndpoint] = useState(service.api_endpoint || '')
  const [reason, setReason] = useState(service.reason || '')
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    setSaving(true)

    try {
      const supabase = createClient()
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession()

      if (sessionError || !session?.access_token) {
        throw new Error('Not authenticated')
      }

      const response = await fetch('/api/admin/services/update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          serviceId: service.id,
          serviceName: service.service_name,
          status,
          apiEndpoint,
          reason,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data?.error || 'Failed to update service')
      }

      alert('Service updated successfully')
      onSave()
    } catch (error) {
      console.error('Error updating service:', error)
      alert(error instanceof Error ? error.message : 'Failed to update service')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
      <div className="w-full max-w-md rounded-lg border border-border bg-background p-6">
        <h2 className="mb-4 text-xl font-bold text-foreground">Edit Service</h2>
        <p className="mb-4 capitalize text-sm text-muted-foreground">
          {service.service_name.replace(/_/g, ' ')}
        </p>

        <div className="mb-6 space-y-4">
          <div>
            <label className="mb-2 block text-sm font-medium text-foreground">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as 'active' | 'maintenance' | 'disabled')}
              className="w-full rounded border border-border bg-background px-3 py-2 text-foreground"
            >
              <option value="active">Active</option>
              <option value="maintenance">Maintenance</option>
              <option value="disabled">Disabled</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-foreground">
              API Endpoint (Optional)
            </label>
            <input
              type="text"
              value={apiEndpoint}
              onChange={(e) => setApiEndpoint(e.target.value)}
              placeholder="https://api.example.com"
              className="w-full rounded border border-border bg-background px-3 py-2 text-foreground"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-foreground">Reason</label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Why is the status changing?"
              className="w-full rounded border border-border bg-background px-3 py-2 text-foreground"
              rows={3}
            />
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 rounded border border-border px-4 py-2 text-foreground hover:bg-muted"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 rounded bg-primary px-4 py-2 text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  )
}