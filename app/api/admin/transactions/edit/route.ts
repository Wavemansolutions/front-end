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
      return NextResponse.json({ error: 'You are not allowed to edit transactions' }, { status: 403 })
    }

    const body = await request.json()
    const { transactionId, status, reason, amount, description } = body

    if (!transactionId) {
      return NextResponse.json({ error: 'transactionId is required' }, { status: 400 })
    }

    const updatePayload: Record<string, any> = {
      edited_by: user.id,
      edited_at: new Date().toISOString(),
      edited_reason: reason?.trim() || 'Admin edit',
    }

    if (typeof status !== 'undefined') updatePayload.status = status
    if (typeof amount !== 'undefined') updatePayload.amount = Number(amount)
    if (typeof description !== 'undefined') updatePayload.description = description

    const { data, error } = await supabase
      .from('wallet_transactions')
      .update(updatePayload)
      .eq('id', transactionId)
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: 'Transaction updated successfully',
      data,
    })
  } catch (error) {
    console.error('[admin transaction edit] error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to edit transaction' },
      { status: 500 }
    )
  }
}