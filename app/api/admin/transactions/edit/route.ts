import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { createAdminRoute } from '@/lib/admin/middleware'
import { logAdminAction } from '@/lib/admin/audit'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export const POST = createAdminRoute(
  async (request, { userId: adminId, adminRole }) => {
    const body = await request.json()
    const { transactionId, userId, newDescription, newStatus, reason, oldValue } = body

    if (!transactionId || !userId || !reason) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Only super_admin and admin can edit transactions
    if (adminRole !== 'super_admin' && adminRole !== 'admin') {
      return NextResponse.json(
        { error: 'Insufficient permissions' },
        { status: 403 }
      )
    }

    try {
      // Update transaction
      const { error: updateError } = await supabase
        .from('wallet_transactions')
        .update({
          description: newDescription || undefined,
          status: newStatus || undefined,
          edited_by: adminId,
          edited_at: new Date().toISOString(),
          edited_reason: reason,
        })
        .eq('id', transactionId)

      if (updateError) throw updateError

      // Log the action
      await logAdminAction(adminId, {
        action: 'edit_transaction',
        targetUserId: userId,
        oldValue,
        newValue: {
          description: newDescription,
          status: newStatus,
        },
        reason,
      })

      return NextResponse.json({
        success: true,
        message: 'Transaction updated successfully',
      })
    } catch (error) {
      console.error('[v0] Transaction edit error:', error)
      return NextResponse.json(
        { error: error instanceof Error ? error.message : 'Failed to update transaction' },
        { status: 500 }
      )
    }
  },
  'admin'
)
