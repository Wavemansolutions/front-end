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
    const { userId } = body

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID required' },
        { status: 400 }
      )
    }

    // Only super_admin can remove roles
    if (adminRole !== 'super_admin') {
      return NextResponse.json(
        { error: 'Only super_admin can remove roles' },
        { status: 403 }
      )
    }

    try {
      // Get the role before deletion
      const { data: existing } = await supabase
        .from('admin_roles')
        .select('role')
        .eq('user_id', userId)
        .single()

      // Delete admin role
      const { error: deleteError } = await supabase
        .from('admin_roles')
        .delete()
        .eq('user_id', userId)

      if (deleteError) throw deleteError

      // Log the action
      await logAdminAction(adminId, {
        action: 'remove_admin_role',
        targetUserId: userId,
        oldValue: { role: existing?.role || null },
        newValue: { role: null },
      })

      return NextResponse.json({
        success: true,
        message: 'Admin role removed successfully',
      })
    } catch (error) {
      console.error('[v0] Role removal error:', error)
      return NextResponse.json(
        { error: error instanceof Error ? error.message : 'Failed to remove role' },
        { status: 500 }
      )
    }
  },
  'super_admin'
)
