import { createClient } from '@supabase/supabase-js'

export type AdminRole = 'super_admin' | 'admin' | 'moderator'

const ROLE_PERMISSIONS: Record<AdminRole, string[]> = {
  super_admin: [
    'manage_users',
    'manage_transactions',
    'adjust_wallets',
    'manage_services',
    'manage_admin_roles',
    'view_audit_logs',
    'manage_api_endpoints',
    'manage_giftcards',
    'manage_pricing',
    'view_analytics',
  ],
  admin: [
    'manage_users',
    'manage_transactions',
    'adjust_wallets',
    'manage_services',
    'view_audit_logs',
    'manage_giftcards',
    'manage_pricing',
    'view_analytics',
  ],
  moderator: ['view_transactions', 'view_audit_logs'],
}

function createAdminSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

export async function isAdmin(userId: string, role?: AdminRole): Promise<boolean> {
  if (!userId) return false

  try {
    const supabase = createAdminSupabase()

    const { data, error } = await supabase
      .from('admin_users')
      .select('role, is_active')
      .eq('user_id', userId)
      .eq('is_active', true)
      .maybeSingle()

    if (error || !data?.role) return false

    const dbRole = String(data.role).replace('-', '_') as AdminRole

    if (role && dbRole !== role && dbRole !== 'super_admin') {
      return false
    }

    return true
  } catch (error) {
    console.error('[admin permissions] isAdmin error:', error)
    return false
  }
}

export async function getAdminRole(userId: string): Promise<AdminRole | null> {
  if (!userId) return null

  try {
    const supabase = createAdminSupabase()

    const { data, error } = await supabase
      .from('admin_users')
      .select('role, is_active')
      .eq('user_id', userId)
      .eq('is_active', true)
      .maybeSingle()

    if (error || !data?.role) return null

    return String(data.role).replace('-', '_') as AdminRole
  } catch (error) {
    console.error('[admin permissions] getAdminRole error:', error)
    return null
  }
}

export async function hasPermission(userId: string, permission: string): Promise<boolean> {
  const role = await getAdminRole(userId)
  if (!role) return false
  return (ROLE_PERMISSIONS[role] || []).includes(permission)
}

export async function hasAnyPermission(userId: string, permissions: string[]): Promise<boolean> {
  const role = await getAdminRole(userId)
  if (!role) return false

  const allowed = ROLE_PERMISSIONS[role] || []
  return permissions.some((permission) => allowed.includes(permission))
}

export async function hasAllPermissions(userId: string, permissions: string[]): Promise<boolean> {
  const role = await getAdminRole(userId)
  if (!role) return false

  const allowed = ROLE_PERMISSIONS[role] || []
  return permissions.every((permission) => allowed.includes(permission))
}

export async function requireAdminRole(
  userId: string,
  requiredRole?: AdminRole
): Promise<AdminRole> {
  const userRole = await getAdminRole(userId)

  if (!userRole) {
    throw new Error('Access denied: Admin role required')
  }

  if (requiredRole && userRole !== requiredRole && userRole !== 'super_admin') {
    throw new Error(`Access denied: ${requiredRole} role required`)
  }

  return userRole
}

export async function requirePermission(userId: string, permission: string): Promise<void> {
  const allowed = await hasPermission(userId, permission)

  if (!allowed) {
    throw new Error(`Access denied: ${permission} permission required`)
  }
}