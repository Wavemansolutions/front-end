import 'server-only'
import { NextRequest, NextResponse } from 'next/server'
import { createClient as createBearerClient } from '@supabase/supabase-js'
import { createClient } from './server'
import { getSupabaseUrl, getSupabasePublishableKey } from './server-env'
import { getMfaStatus } from './mfa'
export async function requireApiMfa(request: NextRequest) {
 try {
  const cookieClient=await createClient()
  const bearer=request.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1]
  const client=bearer?createBearerClient(getSupabaseUrl(),getSupabasePublishableKey(),{auth:{persistSession:false,autoRefreshToken:false},global:{headers:{Authorization:`Bearer ${bearer}`}}}):cookieClient
  const {data:{user},error}=await client.auth.getUser(bearer)
  if(error||!user)return NextResponse.json({error:'Unauthorized'},{status:401})
  if(bearer){
   const {data:{user:cookieUser}}=await cookieClient.auth.getUser()
   if(cookieUser && (cookieUser.id!==user.id || !(await getMfaStatus(cookieClient)).allowed))return NextResponse.json({error:'MFA_REQUIRED'},{status:403})
  }
  if(!(await getMfaStatus(client)).allowed)return NextResponse.json({error:'MFA_REQUIRED'},{status:403})
  return null
 }catch{return NextResponse.json({error:'MFA_STATUS_UNAVAILABLE'},{status:503})}
}
