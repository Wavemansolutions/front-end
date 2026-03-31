import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const requestUrl = new URL(request.url)
    const code = requestUrl.searchParams.get('code')

    if (code) {
      const supabase = await createClient()
      const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code)

      if (exchangeError) {
        return NextResponse.redirect(
          `${requestUrl.origin}/auth/error?message=${encodeURIComponent(exchangeError.message)}`
        )
      }

      // Redirect to dashboard after successful authentication
      return NextResponse.redirect(`${requestUrl.origin}/dashboard`)
    }

    // Return to login if no code is provided
    return NextResponse.redirect(`${requestUrl.origin}/auth/login`)
  } catch (error) {
    console.error('Auth callback error:', error)
    return NextResponse.redirect(
      `${new URL(request.url).origin}/auth/error?message=${encodeURIComponent('Authentication failed')}`
    )
  }
}
