import { requireApiMfa } from '@/lib/supabase/require-mfa'
import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { MANAGED_SERVICES } from '@/lib/services/catalog'

function normalizeRole(value: unknown) {
  return String(value || '').trim().toLowerCase().replace(/-/g, '_')
}

function isAllowedAdminRole(role: unknown) {
  const normalized = normalizeRole(role)
  return normalized === 'super_admin' || normalized === 'superadmin' || normalized === 'admin'
}

export async function POST(request: NextRequest) {
  const mfaDenied = await requireApiMfa(request);
  if (mfaDenied) return mfaDenied;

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
      return NextResponse.json({ error: 'You are not allowed to manage services' }, { status: 403 })
    }

    const rows = MANAGED_SERVICES.map((service) => ({
      service_name: service.service_name,
      status: 'active' as const,
      reason: service.description,
      updated_at: new Date().toISOString(),
    }))

    const { data, error } = await supabase
      .from('service_status')
      .upsert(rows, { onConflict: 'service_name' })
      .select('*')

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, count: data?.length || 0, data })
  } catch (error) {
    console.error('[admin services sync] error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to sync services' },
      { status: 500 },
    )
  }
}
