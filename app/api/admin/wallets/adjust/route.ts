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

export async function POST(request: NextRequest) {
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
      return NextResponse.json({ error: 'You are not allowed to adjust wallets' }, { status: 403 })
    }

    const body = await request.json()
    const userId = String(body?.userId || '').trim()
    const type = String(body?.type || '').trim()
    const reason = String(body?.reason || '').trim()
    const parsedAmount = Number(body?.amount)

    if (!userId || !['add', 'remove'].includes(type) || !reason || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      return NextResponse.json({ error: 'Missing or invalid required fields' }, { status: 400 })
    }

    const { data: wallet, error: walletError } = await supabase
      .from('wallets')
      .select('id, user_id, balance, currency')
      .eq('user_id', userId)
      .maybeSingle()

    if (walletError) {
      return NextResponse.json({ error: walletError.message }, { status: 500 })
    }

    if (!wallet) {
      return NextResponse.json({ error: 'User wallet not found' }, { status: 404 })
    }

    const oldBalance = Number(wallet.balance || 0)
    const adjustment = type === 'add' ? parsedAmount : -parsedAmount
    const newBalance = oldBalance + adjustment

    if (newBalance < 0) {
      return NextResponse.json({ error: 'Insufficient balance for removal' }, { status: 400 })
    }

    const { error: updateError } = await supabase
      .from('wallets')
      .update({
        balance: newBalance,
        manually_adjusted_by: user.id,
        adjustment_reason: reason,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', userId)

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 })
    }

    const txPayload: Record<string, any> = {
      user_id: userId,
      amount: Math.abs(adjustment),
      type: adjustment >= 0 ? 'credit' : 'debit',
      status: 'completed',
      description: `Manual wallet ${type === 'add' ? 'credit' : 'debit'} by admin: ${reason}`,
      reference: `ADMIN-WALLET-${Date.now()}`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    if (wallet.id) {
      txPayload.wallet_id = wallet.id
    }

    const { error: txError } = await supabase
      .from('wallet_transactions')
      .insert(txPayload)

    if (txError) {
      return NextResponse.json({ error: txError.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      oldBalance,
      newBalance,
      adjustment,
      currency: wallet.currency || 'NGN',
      message: `Wallet ${type === 'add' ? 'credited' : 'debited'} successfully`,
    })
  } catch (error) {
    console.error('[admin wallet adjust] fatal error:', error)

    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to adjust wallet' },
      { status: 500 }
    )
  }
}