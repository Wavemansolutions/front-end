import { requireApiMfa } from '@/lib/supabase/require-mfa'
import { getSupabasePublishableKey, getSupabaseSecretKey, getSupabaseUrl } from '@/lib/supabase/server-env'
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

function getEnv(name: string) {
  const value = process.env[name]
  if (!value) throw new Error(`Missing environment variable: ${name}`)
  return value
}

export async function POST(request: NextRequest) {
  const mfaDenied = await requireApiMfa(request);
  if (mfaDenied) return mfaDenied;

  try {
    const body = await request.json()
    const userId = String(body.userId || '').trim()
    const method = String(body.method || '').trim().toLowerCase()

    if (!userId) {
      return NextResponse.json({ error: 'Missing user id.' }, { status: 400 })
    }

    if (!['nin', 'bvn', 'skip'].includes(method)) {
      return NextResponse.json(
        { error: 'Invalid verification method.' },
        { status: 400 }
      )
    }

    const supabaseUrl = getSupabaseUrl()
    const serviceRoleKey = getSupabaseSecretKey()

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })

    if (method === 'skip') {
      return NextResponse.json({
        success: true,
        next: '/login',
      })
    }

    const { error } = await adminClient
      .from('user_identity_verifications')
      .insert({
        user_id: userId,
        method,
        status: 'pending',
      })

    if (error) {
      return NextResponse.json(
        { error: 'Could not start identity verification.' },
        { status: 500 }
      )
    }

    await adminClient
      .from('profiles')
      .update({ identity_verification_status: 'pending' })
      .eq('id', userId)

    return NextResponse.json({
      success: true,
      next: `/verify-identity?method=${method}`,
    })
  } catch (error) {
    console.error('identity start error:', error)
    return NextResponse.json(
      { error: 'Something went wrong while starting verification.' },
      { status: 500 }
    )
  }
}