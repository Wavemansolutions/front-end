'use client'

import { useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { ManagedServiceStatus } from './catalog'

export type ServiceStatusRow = {
  id: string
  service_name: string
  status: ManagedServiceStatus
  api_endpoint: string | null
  reason: string | null
  created_at: string
  updated_at: string
}

export function useServiceStatus(serviceName: string) {
  const [row, setRow] = useState<ServiceStatusRow | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    async function load() {
      try {
        setLoading(true)
        const supabase = createClient()
        const { data, error } = await supabase
          .from('service_status')
          .select('*')
          .eq('service_name', serviceName)
          .maybeSingle()

        if (error) throw error
        if (active) setRow((data as ServiceStatusRow | null) || null)
      } catch (error) {
        console.error('[service status] failed to load service status', serviceName, error)
        if (active) setRow(null)
      } finally {
        if (active) setLoading(false)
      }
    }

    load()
    return () => {
      active = false
    }
  }, [serviceName])

  const status = useMemo<ManagedServiceStatus>(() => row?.status || 'active', [row])

  return {
    row,
    loading,
    status,
    reason: row?.reason || '',
    isBlocked: status === 'maintenance' || status === 'disabled',
  }
}
