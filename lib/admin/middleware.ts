import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { getAdminRole } from './permissions'

export async function adminAuthMiddleware(
  request: NextRequest,
  requiredRole?: 'super_admin' | 'admin'
) {
  try {
    const authHeader = request.headers.get('authorization')

    if (!authHeader?.startsWith('Bearer ')) {
      return {
        authenticated: false,
        error: 'Missing authorization header',
      }
    }

    const token = authHeader.slice(7)

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser(token)

    if (error || !user) {
      return {
        authenticated: false,
        error: 'Invalid token',
      }
    }

    const adminRole = await getAdminRole(user.id)

    if (!adminRole) {
      return {
        authenticated: false,
        error: 'User is not an admin',
        userId: user.id,
      }
    }

    if (requiredRole && adminRole !== requiredRole && adminRole !== 'super_admin') {
      return {
        authenticated: false,
        error: `${requiredRole} role required`,
        userId: user.id,
        adminRole,
      }
    }

    return {
      authenticated: true,
      userId: user.id,
      adminRole,
      userEmail: user.email || '',
    }
  } catch (error) {
    console.error('[admin middleware] error:', error)
    return {
      authenticated: false,
      error: 'Authentication failed',
    }
  }
}

export function createAdminRoute(
  handler: (
    req: NextRequest,
    context: { userId: string; adminRole: string; userEmail: string }
  ) => Promise<NextResponse>,
  requiredRole?: 'super_admin' | 'admin'
) {
  return async (request: NextRequest) => {
    const auth = await adminAuthMiddleware(request, requiredRole)

    if (!auth.authenticated) {
      return NextResponse.json({ error: auth.error }, { status: 401 })
    }

    try {
      return await handler(request, {
        userId: auth.userId!,
        adminRole: auth.adminRole!,
        userEmail: auth.userEmail!,
      })
    } catch (error) {
      console.error('[admin route] error:', error)
      return NextResponse.json(
        { error: error instanceof Error ? error.message : 'Internal server error' },
        { status: 500 }
      )
    }
  }
}