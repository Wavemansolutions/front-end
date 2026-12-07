import { createClient } from '@supabase/supabase-js'
import { getMfaStatus } from './mfa'
import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { getSupabasePublishableKey, getSupabaseUrl } from './server-env'

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(getSupabaseUrl(), getSupabasePublishableKey(), {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        supabaseResponse = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options),
        )
      },
    },
  })

  const path=request.nextUrl.pathname
  const api=path.startsWith('/api/')
  const exempt=path.startsWith('/api/auth/') || ['/api/paystack/webhook','/api/monnify/webhook'].includes(path)
  const protectedPath=/^\/(dashboard|protected|admin|verify-identity)(?:\/|$)/.test(path) || (api && !exempt)
  if (!protectedPath) return supabaseResponse
  const deny=(status:number, reason:string)=>{
    const response=api ? NextResponse.json({error:reason},{status}) : NextResponse.redirect(new URL(path.startsWith('/verify-identity')?'/login?next=verify-identity':'/login',request.url))
    supabaseResponse.cookies.getAll().forEach(c=>response.cookies.set(c))
    response.headers.set('Cache-Control','private, no-store')
    return response
  }
  try {
    const bearer=api && request.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1]
    const client=bearer ? createClient(getSupabaseUrl(),getSupabasePublishableKey(),{auth:{persistSession:false,autoRefreshToken:false},global:{headers:{Authorization:`Bearer ${bearer}`}}}) : supabase
    const {data:{user},error}=await client.auth.getUser(bearer || undefined)
    if(error || !user) return deny(401,'Unauthorized')
    if(bearer){
      const {data:{user:cookieUser}}=await supabase.auth.getUser()
      if(cookieUser && cookieUser.id!==user.id) return deny(403,'Session mismatch')
      // Routes that use cookies must not accept a different assurance session.
      if(cookieUser && !(await getMfaStatus(supabase)).allowed) return deny(403,'MFA_REQUIRED')
    }
    if(!(await getMfaStatus(client)).allowed) return deny(403,'MFA_REQUIRED')
    supabaseResponse.headers.set('Cache-Control','private, no-store')
    return supabaseResponse
  } catch { return deny(503,'MFA_STATUS_UNAVAILABLE') }
}
