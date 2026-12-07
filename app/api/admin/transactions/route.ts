import { requireApiMfa } from '@/lib/supabase/require-mfa'
import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

function normalizeRole(value: unknown) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/-/g, '_')
}

function canViewTransactions(role: unknown) {
  const normalized = normalizeRole(role)
  return ['super_admin', 'superadmin', 'admin', 'moderator'].includes(normalized)
}

export async function GET(request: NextRequest) {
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
      return NextResponse.json({ error: 'Invalid or expired session' }, { status: 401 })
    }

    const { data: adminUser, error: adminError } = await supabase
      .from('admin_users')
      .select('role, is_active')
      .eq('user_id', user.id)
      .eq('is_active', true)
      .maybeSingle()

    if (adminError || !adminUser || !canViewTransactions(adminUser.role)) {
      return NextResponse.json({ error: 'You are not allowed to view transactions' }, { status: 403 })
    }

    const url = new URL(request.url)
    const type = String(url.searchParams.get('type') || 'all').toLowerCase()
    const requestedLimit = Number(url.searchParams.get('limit') || 200)
    const limit = Number.isFinite(requestedLimit)
      ? Math.min(Math.max(Math.trunc(requestedLimit), 1), 500)
      : 200

    let query = supabase
      .from('wallet_transactions')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit)

    if (type === 'credit' || type === 'debit') {
      query = query.eq('type', type)
    }

    const { data: transactionRows, error: transactionError } = await query

    if (transactionError) {
      return NextResponse.json({ error: transactionError.message }, { status: 500 })
    }

    const userIds = Array.from(
      new Set((transactionRows || []).map((transaction: any) => transaction.user_id).filter(Boolean))
    )

    let profiles: any[] = []

    if (userIds.length > 0) {
      const { data: profileRows, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .in('id', userIds)

      if (profileError) {
        console.error('[admin transactions] profile lookup failed:', profileError.message)
      } else {
        profiles = profileRows || []
      }
    }

    const profileMap = new Map(profiles.map((profile) => [profile.id, profile]))

    const transactions = (transactionRows || []).map((transaction: any) => {
      const profile = profileMap.get(transaction.user_id)
      const userName =
        profile?.full_name ||
        [profile?.first_name, profile?.last_name].filter(Boolean).join(' ') ||
        'Unknown User'

      return {
        ...transaction,
        user_name: userName,
        user_email: profile?.email || null,
        user_phone: profile?.phone || null,
      }
    })

    return NextResponse.json({
      success: true,
      count: transactions.length,
      transactions,
    })
  } catch (error) {
    console.error('[admin transactions] fatal error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to fetch transactions' },
      { status: 500 }
    )
  }
}
