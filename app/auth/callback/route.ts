import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const requestUrl = new URL(request.url)
    const code = requestUrl.searchParams.get('code')
    const origin = process.env.NEXT_PUBLIC_SITE_URL || requestUrl.origin

    if (code) {
      const supabase = await createClient()
      const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code)

      if (exchangeError) {
        return NextResponse.redirect(`${origin}/auth/error?error=access_denied&error_description=${encodeURIComponent(exchangeError.message)}`)
      }

      return NextResponse.redirect(`${origin}/dashboard`)
    }

    return NextResponse.redirect(`${origin}/login`)
  } catch (error) {
    console.error('Auth callback error:', error)
    const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin
    return NextResponse.redirect(`${origin}/auth/error?error=access_denied&error_description=${encodeURIComponent('Authentication failed')}`)
  }
}
