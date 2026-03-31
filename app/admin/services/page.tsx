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
    fetchServices()
  }, [])

  const fetchServices = async () => {
    try {
      setLoading(true)
      const supabase = createClient()

      const { data, error } = await supabase
        .from('service_status')
        .select('*')
        .order('service_name')

      if (error) throw error
      setServices(data || [])
    } catch (error) {
      console.error('[v0] Failed to fetch services:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-foreground">Service Management</h1>
      </div>

      {loading ? (
        <div className="text-center text-muted-foreground">Loading services...</div>
      ) : services.length === 0 ? (
        <div className="text-center text-muted-foreground py-8">No services found</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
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
            fetchServices()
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
    <div className="border border-border rounded-lg p-4 bg-card">
      <div className="flex justify-between items-start mb-3">
        <h3 className="font-semibold text-foreground capitalize">{service.service_name}</h3>
        <span className={`px-2 py-1 rounded text-xs font-medium ${statusColors[service.status]}`}>
          {service.status.charAt(0).toUpperCase() + service.status.slice(1)}
        </span>
      </div>

      {service.api_endpoint && (
        <div className="mb-3">
          <p className="text-xs text-muted-foreground">API Endpoint</p>
          <p className="text-xs font-mono text-foreground truncate">{service.api_endpoint}</p>
        </div>
      )}

      {service.reason && (
        <div className="mb-3">
          <p className="text-xs text-muted-foreground">Reason</p>
          <p className="text-xs text-foreground">{service.reason}</p>
        </div>
      )}

      <button
        onClick={onEdit}
        className="w-full px-3 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 font-medium"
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
      // Get the session token
      const supabase = createClient()
      const { data: { session }, error: sessionError } = await supabase.auth.getSession()

      if (sessionError || !session) {
        throw new Error('Not authenticated')
      }

      const response = await fetch('/api/admin/services/update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          serviceName: service.service_name,
          status,
          apiEndpoint,
          reason,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to update service')
      }

      alert('Service updated successfully')
      onSave()
    } catch (error) {
      console.error('[v0] Error updating service:', error)
      alert(error instanceof Error ? error.message : 'Failed to update service')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-background border border-border rounded-lg p-6 max-w-md w-full">
        <h2 className="text-xl font-bold text-foreground mb-4">Edit Service</h2>
        <p className="text-sm text-muted-foreground mb-4 capitalize">{service.service_name}</p>

        <div className="space-y-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as any)}
              className="w-full px-3 py-2 border border-border rounded text-foreground bg-background"
            >
              <option value="active">Active</option>
              <option value="maintenance">Maintenance</option>
              <option value="disabled">Disabled</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1">API Endpoint (Optional)</label>
            <input
              type="text"
              value={apiEndpoint}
              onChange={(e) => setApiEndpoint(e.target.value)}
              placeholder="https://api.example.com"
              className="w-full px-3 py-2 border border-border rounded text-foreground bg-background"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1">Reason</label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Why is the status changing?"
              className="w-full px-3 py-2 border border-border rounded text-foreground bg-background"
              rows={3}
            />
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 border border-border rounded hover:bg-muted text-foreground"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 px-4 py-2 bg-primary text-primary-foreground rounded hover:bg-primary/90 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  )
}
