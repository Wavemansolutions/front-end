import { requireApiMfa } from '@/lib/supabase/require-mfa'
import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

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
      return NextResponse.json({ error: 'You are not allowed to adjust wallets' }, { status: 403 })
    }

    const body = await request.json()

    const userId = String(body?.userId || '').trim()
    const type = String(body?.type || '').trim()
    const reason = String(body?.reason || '').trim()
    const parsedAmount = Number(body?.amount)

    if (!userId || !['add', 'remove'].includes(type)) {
      return NextResponse.json({ error: 'Invalid adjustment type or user' }, { status: 400 })
    }

    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      return NextResponse.json({ error: 'Enter a valid amount' }, { status: 400 })
    }

    if (!reason) {
      return NextResponse.json({ error: 'Reason is required' }, { status: 400 })
    }

    // 1) Try to find wallet
    let { data: wallet, error: walletError } = await supabase
      .from('wallets')
      .select('id, user_id, balance, currency')
      .eq('user_id', userId)
      .maybeSingle()

    if (walletError) {
      return NextResponse.json({ error: walletError.message }, { status: 500 })
    }

    // 2) If wallet does not exist, create it automatically
    if (!wallet) {
      const { data: newWallet, error: createWalletError } = await supabase
        .from('wallets')
        .insert({
          user_id: userId,
          balance: 0,
          currency: 'NGN',
        })
        .select('id, user_id, balance, currency')
        .single()

      if (createWalletError) {
        return NextResponse.json(
          { error: createWalletError.message || 'Failed to create wallet for user' },
          { status: 500 }
        )
      }

      wallet = newWallet
    }

    const oldBalance = Number(wallet.balance || 0)
    const adjustment = type === 'add' ? parsedAmount : -parsedAmount
    const newBalance = oldBalance + adjustment

    if (newBalance < 0) {
      return NextResponse.json({ error: 'Insufficient balance for removal' }, { status: 400 })
    }

    // 3) Update wallet balance
    const { error: updateError } = await supabase
      .from('wallets')
      .update({
        balance: newBalance,
        updated_at: new Date().toISOString(),
      })
      .eq('id', wallet.id)

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 })
    }

    // 4) Record transaction
    const txPayload: Record<string, any> = {
      user_id: userId,
      amount: Math.abs(adjustment),
      type: adjustment >= 0 ? 'credit' : 'debit',
      status: 'completed',
      description: `Manual wallet ${type === 'add' ? 'credit' : 'debit'} by admin: ${reason}`,
      transaction_type: type === 'add' ? 'topup' : 'service',
      reference: `ADMIN-WALLET-${Date.now()}`,
      created_at: new Date().toISOString(),
    }

    // only include wallet_id if your schema supports it
    if (wallet.id) {
      txPayload.wallet_id = wallet.id
    }

    const { error: txError } = await supabase
      .from('wallet_transactions')
      .insert(txPayload)

    if (txError) {
      const { error: rollbackError } = await supabase
        .from('wallets')
        .update({
          balance: oldBalance,
          updated_at: new Date().toISOString(),
        })
        .eq('id', wallet.id)

      if (rollbackError) {
        console.error('[admin wallet adjust] ledger insert and rollback failed:', {
          transactionError: txError.message,
          rollbackError: rollbackError.message,
          userId,
          walletId: wallet.id,
          oldBalance,
          attemptedBalance: newBalance,
        })

        return NextResponse.json(
          {
            error: 'Transaction record failed and wallet rollback also failed. Check Supabase immediately.',
          },
          { status: 500 }
        )
      }

      return NextResponse.json(
        { error: `Wallet adjustment was cancelled because transaction history could not be recorded: ${txError.message}` },
        { status: 500 }
      )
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