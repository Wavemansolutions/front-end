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

    const { data: adminRoleRow } = await supabase
      .from('admin_roles')
      .select('role')
      .eq('user_id', user.id)
      .maybeSingle()

    const { data: adminUserRow } = await supabase
      .from('admin_users')
      .select('role, is_active')
      .eq('user_id', user.id)
      .maybeSingle()

    const effectiveRole =
      adminRoleRow?.role ||
      (adminUserRow?.is_active ? adminUserRow.role : null)

    if (!effectiveRole || !['super_admin', 'admin'].includes(effectiveRole)) {
      return NextResponse.json({ error: 'User not admin' }, { status: 403 })
    }

    const body = await request.json()
    const { userId, amount, type, reason } = body

    const parsedAmount = Number(amount)

    if (
      !userId ||
      Number.isNaN(parsedAmount) ||
      parsedAmount <= 0 ||
      !['add', 'remove'].includes(type) ||
      !reason?.trim()
    ) {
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
        adjustment_reason: reason.trim(),
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', userId)

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 })
    }

    const txPayload: Record<string, any> = {
      wallet_id: wallet.id,
      user_id: userId,
      amount: adjustment,
      type: adjustment >= 0 ? 'credit' : 'debit',
      description: `Manual wallet adjustment: ${reason.trim()}`,
      status: 'completed',
    }

    const { error: txError } = await supabase
      .from('wallet_transactions')
      .insert(txPayload)

    if (txError) {
      return NextResponse.json({ error: txError.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: 'Wallet adjusted successfully',
      oldBalance,
      newBalance,
      adjustment,
      currency: wallet.currency || 'NGN',
    })
  } catch (error) {
    console.error('[wallet adjust route] fatal error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to adjust wallet' },
      { status: 500 }
    )
  }
}