import { createClient } from '@supabase/supabase-js'

export interface AuditLogEntry {
  action: string
  targetUserId?: string
  oldValue?: Record<string, any>
  newValue?: Record<string, any>
  reason?: string
  ipAddress?: string
}

function createAdminSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

export async function logAdminAction(adminId: string, entry: AuditLogEntry): Promise<void> {
  try {
    const supabase = createAdminSupabase()

    const { error } = await supabase.from('admin_audit_logs').insert({
      admin_id: adminId,
      action: entry.action,
      target_user_id: entry.targetUserId || null,
      old_value: entry.oldValue || null,
      new_value: entry.newValue || null,
      reason: entry.reason || null,
      ip_address: entry.ipAddress || null,
    })

    if (error) {
      console.error('[v0] Failed to log admin action:', error)
    }
  } catch (error) {
    console.error('[v0] Failed to log admin action:', error)
  }
}

export async function getAuditLogs(filters?: {
  adminId?: string
  action?: string
  targetUserId?: string
  fromDate?: Date
  toDate?: Date
  limit?: number
}) {
  try {
    const supabase = createAdminSupabase()

    let query = supabase
      .from('admin_audit_logs')
      .select('*')
      .order('created_at', { ascending: false })

    if (filters?.adminId) query = query.eq('admin_id', filters.adminId)
    if (filters?.action) query = query.eq('action', filters.action)
    if (filters?.targetUserId) query = query.eq('target_user_id', filters.targetUserId)
    if (filters?.fromDate) query = query.gte('created_at', filters.fromDate.toISOString())
    if (filters?.toDate) query = query.lte('created_at', filters.toDate.toISOString())

    query = query.limit(filters?.limit || 100)

    const { data, error } = await query
    if (error) throw error

    return data || []
  } catch (error) {
    console.error('[v0] Failed to get audit logs:', error)
    return []
  }
}