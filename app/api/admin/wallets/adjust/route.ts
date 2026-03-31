import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { createAdminRoute } from '@/lib/admin/middleware'

export const POST = createAdminRoute(
  async (request, { userId: adminId, adminRole }) => {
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

    try {
      const body = await request.json()
      const { userId, amount, type, reason } = body

      const parsedAmount = Number(amount)

      if (!userId || !parsedAmount || !['add', 'remove'].includes(type) || !reason?.trim()) {
        return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
      }

      if (adminRole !== 'super_admin' && adminRole !== 'admin') {
        return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 })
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
          manually_adjusted_by: adminId,
          adjustment_reason: reason.trim(),
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId)

      if (updateError) {
        return NextResponse.json({ error: updateError.message }, { status: 500 })
      }

      const { error: txError } = await supabase
        .from('wallet_transactions')
        .insert({
          user_id: userId,
          amount: adjustment,
          type: adjustment >= 0 ? 'credit' : 'debit',
          description: `Manual wallet adjustment: ${reason.trim()}`,
          status: 'success',
        })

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
      console.error('[wallet adjust route] error:', error)
      return NextResponse.json(
        { error: error instanceof Error ? error.message : 'Failed to adjust wallet' },
        { status: 500 }
      )
    }
  },
  'admin'
)