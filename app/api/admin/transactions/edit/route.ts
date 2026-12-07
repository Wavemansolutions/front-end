import { requireApiMfa } from '@/lib/supabase/require-mfa'
import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

function normalizeRole(value: unknown) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/-/g, '_')
}

function canEditTransactions(role: unknown) {
  const normalized = normalizeRole(role)
  return ['super_admin', 'superadmin', 'admin'].includes(normalized)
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
      return NextResponse.json({ error: 'Invalid or expired session' }, { status: 401 })
    }

    const { data: adminUser, error: adminError } = await supabase
      .from('admin_users')
      .select('role, is_active')
      .eq('user_id', user.id)
      .eq('is_active', true)
      .maybeSingle()

    if (adminError || !adminUser || !canEditTransactions(adminUser.role)) {
      return NextResponse.json({ error: 'You are not allowed to edit transactions' }, { status: 403 })
    }

    const body = await request.json()
    const transactionId = String(body?.transactionId || '').trim()
    const reason = String(body?.reason || '').trim()
    const description =
      typeof body?.newDescription !== 'undefined' ? body.newDescription : body?.description
    const rawStatus = typeof body?.newStatus !== 'undefined' ? body.newStatus : body?.status
    const normalizedStatus = String(rawStatus || '').toLowerCase() === 'success'
      ? 'completed'
      : String(rawStatus || '').toLowerCase()

    if (!transactionId) {
      return NextResponse.json({ error: 'transactionId is required' }, { status: 400 })
    }

    if (!reason) {
      return NextResponse.json({ error: 'Reason for edit is required' }, { status: 400 })
    }

    if (normalizedStatus && !['pending', 'completed', 'failed'].includes(normalizedStatus)) {
      return NextResponse.json({ error: 'Invalid transaction status' }, { status: 400 })
    }

    const updatePayload: Record<string, unknown> = {
      edited_by: user.id,
      edited_at: new Date().toISOString(),
      edited_reason: reason,
    }

    if (typeof description !== 'undefined') {
      updatePayload.description = String(description)
    }

    if (normalizedStatus) {
      updatePayload.status = normalizedStatus
    }

    const { data, error } = await supabase
      .from('wallet_transactions')
      .update(updatePayload)
      .eq('id', transactionId)
      .select('*')
      .maybeSingle()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    if (!data) {
      return NextResponse.json({ error: 'Transaction not found' }, { status: 404 })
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
