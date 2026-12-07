import { requireApiMfa } from '@/lib/supabase/require-mfa'
import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

type AdminRole = 'super_admin' | 'admin' | 'moderator'

function normalizeAdminRole(role: unknown): AdminRole | null {
  const normalized = String(role || '')
    .trim()
    .toLowerCase()
    .replace(/-/g, '_')

  if (normalized === 'superadmin') return 'super_admin'
  if (normalized === 'super_admin' || normalized === 'admin' || normalized === 'moderator') {
    return normalized
  }

  return null
}

export async function GET(request: NextRequest) {
  const mfaDenied = await requireApiMfa(request);
  if (mfaDenied) return mfaDenied;

  try {
    const authClient = await createClient()
    const {
      data: { user },
      error: authError,
    } = await authClient.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { isAdmin: false, role: null },
        {
          status: 401,
          headers: { 'Cache-Control': 'no-store' },
        }
      )
    }

    // Use the server-only secret key so RLS cannot hide the current user's
    // admin record from the navigation check.
    const adminClient = createAdminClient()
    const { data: adminUser, error: adminError } = await adminClient
      .from('admin_users')
      .select('role, is_active')
      .eq('user_id', user.id)
      .maybeSingle()

    if (adminError) {
      console.error('[admin me] Failed to read admin role:', adminError)
      return NextResponse.json(
        { error: 'Unable to verify admin access' },
        {
          status: 500,
          headers: { 'Cache-Control': 'no-store' },
        }
      )
    }

    const role = adminUser?.is_active ? normalizeAdminRole(adminUser.role) : null

    return NextResponse.json(
      {
        isAdmin: Boolean(role),
        role,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (error) {
    console.error('[admin me] Unexpected error:', error)
    return NextResponse.json(
      { error: 'Unable to verify admin access' },
      {
        status: 500,
        headers: { 'Cache-Control': 'no-store' },
      }
    )
  }
}
