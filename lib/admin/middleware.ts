import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { getAdminRole } from './permissions'

/**
 * Middleware to protect admin routes
 * Place this in your API routes that require admin access
 */
export async function adminAuthMiddleware(request: NextRequest, requiredRole?: 'super_admin' | 'admin') {
  try {
    // Get the authorization header
    const authHeader = request.headers.get('authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return {
        authenticated: false,
        error: 'Missing authorization header',
      }
    }

    // Extract the token
    const token = authHeader.slice(7)

    // Verify the token with Supabase
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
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

    // Check admin role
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
      userEmail: user.email,
    }
  } catch (error) {
    console.error('[v0] Admin auth middleware error:', error)
    return {
      authenticated: false,
      error: 'Authentication failed',
    }
  }
}

/**
 * Protected admin route wrapper
 */
export function createAdminRoute(
  handler: (req: NextRequest, context: { userId: string; adminRole: string; userEmail: string }) => Promise<NextResponse>,
  requiredRole?: 'super_admin' | 'admin'
) {
  return async (request: NextRequest) => {
    const auth = await adminAuthMiddleware(request, requiredRole as any)

    if (!auth.authenticated) {
      return NextResponse.json(
        { error: auth.error },
        { status: 401 }
      )
    }

    try {
      return await handler(request, {
        userId: auth.userId!,
        adminRole: auth.adminRole!,
        userEmail: auth.userEmail!,
      })
    } catch (error) {
      console.error('[v0] Admin route error:', error)
      return NextResponse.json(
        { error: error instanceof Error ? error.message : 'Internal server error' },
        { status: 500 }
      )
    }
  }
}
