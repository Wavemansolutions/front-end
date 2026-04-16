import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import type { ManagedServiceStatus } from '@/lib/services/catalog'

function normalizeRole(value: unknown) {
  return String(value || '').trim().toLowerCase().replace(/-/g, '_')
}

function isAllowedAdminRole(role: unknown) {
  const normalized = normalizeRole(role)
  return normalized === 'super_admin' || normalized === 'superadmin' || normalized === 'admin'
}

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null

    if (!token) {
      return NextResponse.json({ error: 'Missing authorization token' }, { status: 401 })
    }

    const supabase = createAdminClient()

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser(token)

    if (userError || !user) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
    }

    const { data: adminUser, error: adminError } = await supabase
      .from('admin_users')
      .select('role, is_active')
      .eq('user_id', user.id)
      .eq('is_active', true)
      .maybeSingle()

    if (adminError || !adminUser || !isAllowedAdminRole(adminUser.role)) {
      return NextResponse.json({ error: 'You are not allowed to update services' }, { status: 403 })
    }

    const body = await request.json()

    const serviceId = String(body?.serviceId || '').trim()
    const serviceName = String(body?.serviceName || '').trim().toLowerCase()
    const status = String(body?.status || '').trim().toLowerCase() as ManagedServiceStatus
    const apiEndpoint = body?.apiEndpoint ? String(body.apiEndpoint).trim() : null
    const reason = body?.reason ? String(body.reason).trim() : null

    if (!serviceId && !serviceName) {
      return NextResponse.json({ error: 'serviceId or serviceName is required' }, { status: 400 })
    }

    if (!['active', 'maintenance', 'disabled'].includes(status)) {
      return NextResponse.json({ error: 'Invalid service status' }, { status: 400 })
    }

    const updatePayload = {
      status,
      api_endpoint: apiEndpoint,
      reason,
      updated_at: new Date().toISOString(),
    }

    let query = supabase.from('service_status').update(updatePayload)
    query = serviceId ? query.eq('id', serviceId) : query.eq('service_name', serviceName)

    const { data, error } = await query.select('*').single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error('[admin services update] error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to update service' },
      { status: 500 },
    )
  }
}
