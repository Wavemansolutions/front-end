import { createClient } from '@/lib/supabase/client'

export type ServiceState = 'active' | 'maintenance' | 'disabled'

export interface ServiceStatusRecord {
  id: string
  service_name: string
  status: ServiceState
  api_endpoint: string | null
  reason: string | null
  created_at?: string
  updated_at?: string
}

export async function getServiceStatus(
  serviceName: string
): Promise<ServiceStatusRecord | null> {
  const supabase = createClient()

  const { data, error } = await supabase
    .from('service_status')
    .select('*')
    .eq('service_name', serviceName)
    .maybeSingle()

  if (error) {
    console.error(`Failed to fetch service status for ${serviceName}:`, error)
    return null
  }

  return data as ServiceStatusRecord | null
}

export function getServiceUnavailableMessage(
  serviceName: string,
  status: ServiceState,
  reason?: string | null
) {
  const formattedName = serviceName.replace(/_/g, ' ')
  const stateText = status === 'maintenance' ? 'under maintenance' : 'disabled'

  return `${formattedName} is currently ${stateText}. Please contact support for assistance${
    reason ? `. Reason: ${reason}` : '.'
  }`
}