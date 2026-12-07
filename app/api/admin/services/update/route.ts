import { requireApiMfa } from '@/lib/supabase/require-mfa'
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

type ServiceStatus = 'active' | 'maintenance' | 'disabled'

export async function POST(request: NextRequest) {
  const mfaDenied = await requireApiMfa(request);
  if (mfaDenied) return mfaDenied;

  try {
    const authHeader = request.headers.get('authorization')
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null

    if (!token) {
      return NextResponse.json({ error: 'Missing authorization token' }, { status: 401 })
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        global: {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      }
    )

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser(token)

    if (userError || !user) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
    }

    const { data: adminRow, error: adminError } = await supabase
      .from('admin_users')
      .select('role,is_active')
      .eq('user_id', user.id)
      .maybeSingle()

    if (adminError) {
      return NextResponse.json({ error: adminError.message }, { status: 500 })
    }

    if (!adminRow || adminRow.is_active === false) {
      return NextResponse.json({ error: 'You are not allowed to update services' }, { status: 403 })
    }

    const allowedRoles = ['admin', 'super_admin', 'super-admin', 'lower-admin']
    if (!allowedRoles.includes(String(adminRow.role || '').toLowerCase())) {
      return NextResponse.json({ error: 'You are not allowed to update services' }, { status: 403 })
    }

    const body = await request.json()

    const serviceId = typeof body.serviceId === 'string' ? body.serviceId.trim() : ''
    const serviceName = typeof body.serviceName === 'string' ? body.serviceName.trim() : ''
    const status = typeof body.status === 'string' ? body.status.trim() : ''
    const apiEndpoint =
      typeof body.apiEndpoint === 'string' && body.apiEndpoint.trim().length > 0
        ? body.apiEndpoint.trim()
        : null
    const reason =
      typeof body.reason === 'string' && body.reason.trim().length > 0
        ? body.reason.trim()
        : null

    if (!serviceId && !serviceName) {
      return NextResponse.json(
        { error: 'serviceId or serviceName is required' },
        { status: 400 }
      )
    }

    if (!['active', 'maintenance', 'disabled'].includes(status)) {
      return NextResponse.json(
        { error: 'status must be active, maintenance, or disabled' },
        { status: 400 }
      )
    }

    const updatePayload: {
      status: ServiceStatus
      api_endpoint: string | null
      reason: string | null
      updated_at: string
    } = {
      status: status as ServiceStatus,
      api_endpoint: apiEndpoint,
      reason,
      updated_at: new Date().toISOString(),
    }

    let query = supabase.from('service_status').update(updatePayload)

    if (serviceId) {
      query = query.eq('id', serviceId)
    } else {
      query = query.eq('service_name', serviceName)
    }

    const { data, error } = await query.select('*').single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: 'Service updated successfully',
      data,
    })
  } catch (error) {
    console.error('[admin services update] error:', error)
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to update service',
      },
      { status: 500 }
    )
  }
}