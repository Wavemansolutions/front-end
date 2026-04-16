import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

function normalizeRole(value: unknown) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/-/g, '_')
}

function isAllowedAdminRole(role: unknown) {
  const normalized = normalizeRole(role)
  return normalized === 'super_admin' || normalized === 'superadmin' || normalized === 'admin'
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null

    if (!token) {
      return NextResponse.json({ error: 'Missing authorization token' }, { status: 401 })
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        global: {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
        auth: {
          autoRefreshToken: false,
          persistSession: false,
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

    const { data: adminUser, error: adminError } = await supabase
      .from('admin_users')
      .select('role, is_active')
      .eq('user_id', user.id)
      .eq('is_active', true)
      .maybeSingle()

    if (adminError || !adminUser || !isAllowedAdminRole(adminUser.role)) {
      return NextResponse.json({ error: 'You are not allowed to view wallets' }, { status: 403 })
    }

    const { data: walletRows, error: walletError } = await supabase
      .from('wallets')
      .select('id, user_id, balance, currency, created_at, updated_at')
      .order('updated_at', { ascending: false })

    if (walletError) {
      return NextResponse.json({ error: walletError.message }, { status: 500 })
    }

    const userIds = (walletRows || []).map((wallet) => wallet.user_id).filter(Boolean)

    let profileRows: any[] = []

    if (userIds.length > 0) {
      const { data: profiles, error: profileError } = await supabase
        .from('profiles')
        .select('id, email, full_name, first_name, last_name, phone')
        .in('id', userIds)

      if (profileError) {
        return NextResponse.json({ error: profileError.message }, { status: 500 })
      }

      profileRows = profiles || []
    }

    const profileMap = new Map(profileRows.map((profile) => [profile.id, profile]))

    const wallets = (walletRows || []).map((wallet) => {
      const profile = profileMap.get(wallet.user_id)

      const userName =
        profile?.full_name ||
        [profile?.first_name, profile?.last_name].filter(Boolean).join(' ') ||
        'Unknown User'

      return {
        id: wallet.id,
        user_id: wallet.user_id,
        balance: Number(wallet.balance || 0),
        currency: wallet.currency || 'NGN',
        created_at: wallet.created_at || null,
        updated_at: wallet.updated_at || null,
        userEmail: profile?.email || 'No email',
        userName,
        userPhone: profile?.phone || '-',
      }
    })

    return NextResponse.json({
      success: true,
      wallets,
    })
  } catch (error) {
    console.error('[admin wallets] fatal error:', error)

    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to fetch wallets' },
      { status: 500 }
    )
  }
}