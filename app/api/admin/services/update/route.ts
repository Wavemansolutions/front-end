import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null

    if (!token) {
      return NextResponse.json({ error: 'Missing authorization token' }, { status: 401 })
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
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
      .from('admin_roles')
      .select('role')
      .eq('user_id', user.id)
      .maybeSingle()

    if (adminError) {
      return NextResponse.json({ error: adminError.message }, { status: 500 })
    }

    if (!adminRow?.role || !['super_admin', 'admin'].includes(adminRow.role)) {
      return NextResponse.json({ error: 'You are not allowed to update services' }, { status: 403 })
    }

    const body = await request.json()
    const { serviceId, status, config, name, category } = body

    if (!serviceId) {
      return NextResponse.json({ error: 'serviceId is required' }, { status: 400 })
    }

    const updatePayload: Record<string, any> = {
      updated_at: new Date().toISOString(),
    }

    if (typeof status !== 'undefined') updatePayload.status = status
    if (typeof config !== 'undefined') updatePayload.config = config
    if (typeof name !== 'undefined') updatePayload.name = name
    if (typeof category !== 'undefined') updatePayload.category = category

    const { data, error } = await supabase
      .from('service_status')
      .update(updatePayload)
      .eq('id', serviceId)
      .select()
      .single()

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
      { error: error instanceof Error ? error.message : 'Failed to update service' },
      { status: 500 }
    )
  }
}