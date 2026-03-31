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
    const { userId, role } = body

    if (!userId || !['super_admin', 'admin', 'moderator'].includes(role)) {
      return NextResponse.json(
        { error: 'Invalid role' },
        { status: 400 }
      )
    }

    // Only super_admin can assign roles
    if (adminRole !== 'super_admin') {
      return NextResponse.json(
        { error: 'Only super_admin can assign roles' },
        { status: 403 }
      )
    }

    try {
      // Check if admin role already exists
      const { data: existing } = await supabase
        .from('admin_roles')
        .select('role')
        .eq('user_id', userId)
        .single()

      const oldRole = existing?.role || null

      if (existing) {
        // Update existing role
        const { error: updateError } = await supabase
          .from('admin_roles')
          .update({ role })
          .eq('user_id', userId)

        if (updateError) throw updateError
      } else {
        // Insert new role
        const { error: insertError } = await supabase
          .from('admin_roles')
          .insert({ user_id: userId, role })

        if (insertError) throw insertError
      }

      // Log the action
      await logAdminAction(adminId, {
        action: 'assign_admin_role',
        targetUserId: userId,
        oldValue: { role: oldRole },
        newValue: { role },
      })

      return NextResponse.json({
        success: true,
        message: 'Role assigned successfully',
      })
    } catch (error) {
      console.error('[v0] Role assignment error:', error)
      return NextResponse.json(
        { error: error instanceof Error ? error.message : 'Failed to assign role' },
        { status: 500 }
      )
    }
  },
  'super_admin'
)
