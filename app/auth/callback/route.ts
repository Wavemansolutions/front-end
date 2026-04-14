import { type EmailOtpType } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url)
  const origin = process.env.NEXT_PUBLIC_SITE_URL || requestUrl.origin

  const code = requestUrl.searchParams.get('code')
  const token_hash = requestUrl.searchParams.get('token_hash')
  const type = requestUrl.searchParams.get('type') as EmailOtpType | null
  const next = requestUrl.searchParams.get('next') || '/dashboard'

  const redirectTo = new URL(next, origin)
  redirectTo.searchParams.delete('code')
  redirectTo.searchParams.delete('token_hash')
  redirectTo.searchParams.delete('type')
  redirectTo.searchParams.delete('next')

  try {
    const supabase = await createClient()

    // PKCE/code flow
    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code)

      if (error) {
        return NextResponse.redirect(
          `${origin}/auth/error?error=access_denied&error_description=${encodeURIComponent(
            error.message
          )}`
        )
      }

      return NextResponse.redirect(redirectTo.toString())
    }

    // Email confirmation / magic link / recovery token flow
    if (token_hash && type) {
      const { error } = await supabase.auth.verifyOtp({
        token_hash,
        type,
      })

      if (error) {
        return NextResponse.redirect(
          `${origin}/auth/error?error=access_denied&error_description=${encodeURIComponent(
            error.message
          )}`
        )
      }

      return NextResponse.redirect(redirectTo.toString())
    }

    return NextResponse.redirect(
      `${origin}/auth/error?error=access_denied&error_description=${encodeURIComponent(
        'Missing authentication parameters'
      )}`
    )
  } catch (error: any) {
    console.error('Auth callback error:', error)

    return NextResponse.redirect(
      `${origin}/auth/error?error=access_denied&error_description=${encodeURIComponent(
        error?.message || 'Authentication failed'
      )}`
    )
  }
}