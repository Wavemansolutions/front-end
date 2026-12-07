import { requireApiMfa } from '@/lib/supabase/require-mfa'
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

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

    if (!adminRow?.role || adminRow.role !== 'super_admin') {
      return NextResponse.json({ error: 'Only super admin can assign roles' }, { status: 403 })
    }

    const body = await request.json()
    const { userId, role } = body

    if (!userId || !role) {
      return NextResponse.json({ error: 'userId and role are required' }, { status: 400 })
    }

    if (!['super_admin', 'admin', 'moderator'].includes(role)) {
      return NextResponse.json({ error: 'Invalid admin role' }, { status: 400 })
    }

    const { data, error } = await supabase
      .from('admin_roles')
      .upsert(
        {
          user_id: userId,
          role,
        },
        { onConflict: 'user_id' }
      )
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: 'Admin role assigned successfully',
      data,
    })
  } catch (error) {
    console.error('[admin assign role] error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to assign admin role' },
      { status: 500 }
    )
  }
}