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
    const { serviceName, status, apiEndpoint, reason } = body

    if (!serviceName || !status) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Only admin and super_admin can update services
    if (adminRole !== 'super_admin' && adminRole !== 'admin') {
      return NextResponse.json(
        { error: 'Insufficient permissions' },
        { status: 403 }
      )
    }

    try {
      // Get current service status
      const { data: currentService } = await supabase
        .from('service_status')
        .select('status, api_endpoint')
        .eq('service_name', serviceName)
        .single()

      // Update service status
      const { error: updateError } = await supabase
        .from('service_status')
        .update({
          status,
          api_endpoint: apiEndpoint || null,
          reason,
          updated_at: new Date().toISOString(),
        })
        .eq('service_name', serviceName)

      if (updateError) throw updateError

      // Log the action
      await logAdminAction(adminId, {
        action: 'update_service_status',
        oldValue: currentService,
        newValue: { status, api_endpoint: apiEndpoint },
        reason,
      })

      return NextResponse.json({
        success: true,
        message: 'Service updated successfully',
      })
    } catch (error) {
      console.error('[v0] Service update error:', error)
      return NextResponse.json(
        { error: error instanceof Error ? error.message : 'Failed to update service' },
        { status: 500 }
      )
    }
  },
  'admin'
)
