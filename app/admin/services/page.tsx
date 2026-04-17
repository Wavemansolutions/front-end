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

type AdvertSlide = {
  id: number
  badge: string
  title: string
  description: string
  href: string
  cta: string
  gradient: string
  imageUrl?: string
}

const DEFAULT_ADVERTS: AdvertSlide[] = [
  {
    id: 1,
    badge: 'Hot Offer',
    title: 'Buy Airtime & Get Fast Delivery',
    description:
      'Recharge all major networks in seconds with secure wallet payment and instant processing.',
    href: '/dashboard/airtime',
    cta: 'Buy Airtime',
    gradient: 'from-blue-700 via-cyan-600 to-sky-500',
    imageUrl: '',
  },
  {
    id: 2,
    badge: 'Popular Data',
    title: 'Affordable Data Bundles for Every Network',
    description:
      'Browse MTN, Airtel, Glo, and 9mobile plans with smooth checkout and quick activation.',
    href: '/dashboard/data',
    cta: 'Buy Data',
    gradient: 'from-emerald-700 via-green-600 to-lime-500',
    imageUrl: '',
  },
  {
    id: 3,
    badge: 'TV & Utility',
    title: 'Pay Cable and Electricity with Ease',
    description: 'Renew subscriptions and settle bills from one dashboard without stress.',
    href: '/dashboard/cable',
    cta: 'Pay Bills',
    gradient: 'from-violet-700 via-fuchsia-600 to-pink-500',
    imageUrl: '',
  },
  {
    id: 4,
    badge: 'Giftcards',
    title: 'Trade Giftcards at Great Rates',
    description:
      'Select your country and card type, then enjoy a clean and simple giftcard experience.',
    href: '/dashboard/giftcard',
    cta: 'Open Giftcards',
    gradient: 'from-orange-600 via-amber-500 to-yellow-400',
    imageUrl: '',
  },
]

export default function ServicesPage() {
  const [services, setServices] = useState<Service[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedService, setSelectedService] = useState<Service | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)

  const [adverts, setAdverts] = useState<AdvertSlide[]>(DEFAULT_ADVERTS)
  const [advertsLoading, setAdvertsLoading] = useState(true)
  const [advertsSaving, setAdvertsSaving] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    void Promise.all([fetchServices(), fetchAdverts()]).finally(() => {
      setLoading(false)
    })
  }, [])

  const fetchServices = async () => {
    try {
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
    }
  }

  const fetchAdverts = async () => {
    try {
      setAdvertsLoading(true)
      setMessage('')

      const response = await fetch('/api/admin/dashboard-adverts', {
        cache: 'no-store',
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data?.error || 'Failed to load dashboard adverts')
      }

      if (Array.isArray(data?.slides) && data.slides.length > 0) {
        setAdverts(data.slides)
      } else {
        setAdverts(DEFAULT_ADVERTS)
      }
    } catch (error: any) {
      setMessage(error?.message || 'Failed to load dashboard adverts')
      setAdverts(DEFAULT_ADVERTS)
    } finally {
      setAdvertsLoading(false)
    }
  }

  const updateAdvert = (index: number, field: keyof AdvertSlide, value: string) => {
    setAdverts((previous) =>
      previous.map((item, itemIndex) =>
        itemIndex === index
          ? {
              ...item,
              [field]: value,
            }
          : item
      )
    )
  }

  const saveAdverts = async () => {
    try {
      setAdvertsSaving(true)
      setMessage('')

      const supabase = createClient()
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession()

      if (sessionError || !session?.access_token) {
        throw new Error('Your session has expired. Please log in again.')
      }

      const response = await fetch('/api/admin/dashboard-adverts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          slides: adverts.map((slide, index) => ({
            ...slide,
            id: index + 1,
          })),
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data?.error || 'Failed to save dashboard adverts')
      }

      setAdverts(Array.isArray(data?.slides) ? data.slides : adverts)
      setMessage('Dashboard adverts saved successfully.')
    } catch (error: any) {
      setMessage(error?.message || 'Failed to save dashboard adverts')
    } finally {
      setAdvertsSaving(false)
    }
  }

  return (
    <div className="space-y-8">
      <div className="mb-2 flex items-center justify-between">
        <h1 className="text-3xl font-bold text-foreground">Service Management</h1>

        <button
          onClick={() => {
            void fetchServices()
            void fetchAdverts()
          }}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Refresh
        </button>
      </div>

      {message ? (
        <div className="rounded-lg border border-border bg-card px-4 py-3 text-sm text-foreground">
          {message}
        </div>
      ) : null}

      <section className="rounded-xl border border-border bg-card p-6">
        <div className="mb-6">
          <h2 className="text-xl font-bold text-foreground">Dashboard Advert Slider</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Edit the 4 rectangular adverts shown under Services on the user dashboard.
            Add title, write-up, button text, destination link, and image URL.
          </p>
        </div>

        {advertsLoading ? (
          <div className="text-sm text-muted-foreground">Loading dashboard adverts...</div>
        ) : (
          <div className="space-y-6">
            {adverts.map((slide, index) => (
              <div key={slide.id} className="rounded-xl border border-border p-4">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-foreground">Advert {index + 1}</h3>
                  <span className="rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">
                    Slide {index + 1}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  <div className="space-y-4">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-foreground">Badge</label>
                      <input
                        type="text"
                        value={slide.badge}
                        onChange={(e) => updateAdvert(index, 'badge', e.target.value)}
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-foreground"
                        placeholder="Hot Offer"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-medium text-foreground">Title</label>
                      <input
                        type="text"
                        value={slide.title}
                        onChange={(e) => updateAdvert(index, 'title', e.target.value)}
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-foreground"
                        placeholder="Advert title"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-medium text-foreground">Write-up</label>
                      <textarea
                        value={slide.description}
                        onChange={(e) => updateAdvert(index, 'description', e.target.value)}
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-foreground"
                        placeholder="Advert description"
                        rows={4}
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-sm font-medium text-foreground">
                          Button Text
                        </label>
                        <input
                          type="text"
                          value={slide.cta}
                          onChange={(e) => updateAdvert(index, 'cta', e.target.value)}
                          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-foreground"
                          placeholder="Open"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-sm font-medium text-foreground">Link</label>
                        <input
                          type="text"
                          value={slide.href}
                          onChange={(e) => updateAdvert(index, 'href', e.target.value)}
                          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-foreground"
                          placeholder="/dashboard/data or https://..."
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-medium text-foreground">
                        Image URL
                      </label>
                      <input
                        type="text"
                        value={slide.imageUrl || ''}
                        onChange={(e) => updateAdvert(index, 'imageUrl', e.target.value)}
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-foreground"
                        placeholder="https://example.com/advert-image.jpg"
                      />
                    </div>
                  </div>

                  <div>
                    <p className="mb-2 text-sm font-medium text-foreground">Preview</p>
                    <div
                      className={`relative min-h-[250px] overflow-hidden rounded-2xl bg-gradient-to-r ${slide.gradient} p-5 text-white`}
                    >
                      {slide.imageUrl ? (
                        <div
                          className="absolute inset-0 bg-cover bg-center opacity-25"
                          style={{ backgroundImage: `url(${slide.imageUrl})` }}
                        />
                      ) : null}

                      <div className="absolute inset-0 bg-black/20" />
                      <div className="relative z-10 flex h-full flex-col justify-between gap-4">
                        <div>
                          <span className="inline-flex rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em]">
                            {slide.badge || 'Badge'}
                          </span>
                          <h4 className="mt-4 text-2xl font-bold">
                            {slide.title || 'Advert title'}
                          </h4>
                          <p className="mt-3 text-sm text-white/90">
                            {slide.description || 'Advert write-up goes here.'}
                          </p>
                        </div>

                        <div className="inline-flex w-fit rounded-xl bg-white px-4 py-2 text-sm font-semibold text-slate-900">
                          {slide.cta || 'Open'}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}

            <div className="flex justify-end">
              <button
                onClick={() => void saveAdverts()}
                disabled={advertsSaving}
                className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {advertsSaving ? 'Saving...' : 'Save Dashboard Adverts'}
              </button>
            </div>
          </div>
        )}
      </section>

      <section>
        <div className="mb-4">
          <h2 className="text-xl font-bold text-foreground">Service Status Control</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Toggle service maintenance or disable any service when needed.
          </p>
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
      </section>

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
      <div className="mb-3 flex items-start justify-between gap-3">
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
            onClick={() => void handleSave()}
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