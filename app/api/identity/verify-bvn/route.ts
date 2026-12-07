import { requireApiMfa } from '@/lib/supabase/require-mfa'
import { getSupabasePublishableKey, getSupabaseSecretKey, getSupabaseUrl } from '@/lib/supabase/server-env'
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

function getEnv(name: string) {
  const value = process.env[name]
  if (!value) throw new Error(`Missing environment variable: ${name}`)
  return value
}

function maskBvn(bvn: string) {
  if (bvn.length < 4) return '****'
  return `${bvn.slice(0, 2)}${'*'.repeat(Math.max(4, bvn.length - 4))}${bvn.slice(-2)}`
}

function isValidBvn(bvn: string) {
  return /^\d{11}$/.test(bvn)
}

function isValidPhone(phone: string) {
  return /^[0-9+\-\s()]{7,20}$/.test(phone)
}

async function getMonnifyAccessToken() {
  const apiKey = getEnv('MONNIFY_API_KEY')
  const secretKey = getEnv('MONNIFY_SECRET_KEY')
  const baseUrl = getEnv('MONNIFY_BASE_URL')

  const encoded = Buffer.from(`${apiKey}:${secretKey}`).toString('base64')

  const response = await fetch(`${baseUrl}/api/v1/auth/login`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${encoded}`,
      'Content-Type': 'application/json',
    },
    cache: 'no-store',
  })

  const result = await response.json()

  if (!response.ok || !result?.responseBody?.accessToken) {
    throw new Error(result?.responseMessage || 'Unable to authenticate with Monnify')
  }

  return result.responseBody.accessToken as string
}

export async function POST(request: NextRequest) {
  const mfaDenied = await requireApiMfa(request);
  if (mfaDenied) return mfaDenied;

  try {
    const body = await request.json()

    const userId = String(body.userId || '').trim()
    const bvn = String(body.bvn || '').trim()
    const fullName = String(body.fullName || '').trim()
    const dateOfBirth = String(body.dateOfBirth || '').trim()
    const mobileNo = String(body.mobileNo || '').trim()

    if (!userId || !bvn || !fullName || !dateOfBirth || !mobileNo) {
      return NextResponse.json(
        {
          error: 'User ID, BVN, full name, date of birth, and mobile number are required.',
        },
        { status: 400 }
      )
    }

    if (!isValidBvn(bvn)) {
      return NextResponse.json(
        { error: 'BVN must be exactly 11 digits.' },
        { status: 400 }
      )
    }

    if (!isValidPhone(mobileNo)) {
      return NextResponse.json(
        { error: 'Please enter a valid phone number.' },
        { status: 400 }
      )
    }

    const token = await getMonnifyAccessToken()

    const monnifyResponse = await fetch(
      `${getEnv('MONNIFY_BASE_URL')}/api/v1/vas/bvn-details-match`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          bvn,
          name: fullName,
          dateOfBirth,
          mobileNo,
        }),
        cache: 'no-store',
      }
    )

    const monnifyResult = await monnifyResponse.json()

    if (!monnifyResponse.ok || monnifyResult?.requestSuccessful !== true) {
      return NextResponse.json(
        {
          error:
            monnifyResult?.responseMessage ||
            'BVN verification request failed.',
        },
        { status: 400 }
      )
    }

    const responseBody = monnifyResult?.responseBody || {}
    const nameMatch = responseBody?.name?.matchStatus || 'NO_MATCH'
    const nameMatchPercentage = responseBody?.name?.matchPercentage || 0
    const dobMatch = responseBody?.dateOfBirth || 'NO_MATCH'
    const mobileMatch = responseBody?.mobileNo || 'NO_MATCH'

    const isVerified =
      nameMatch === 'FULL_MATCH' &&
      dobMatch === 'FULL_MATCH' &&
      mobileMatch === 'FULL_MATCH'

    const supabase = createClient(
      getSupabaseUrl(),
      getSupabaseSecretKey(),
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    )

    await supabase.from('user_identity_verifications').insert({
      user_id: userId,
      method: 'bvn',
      status: isVerified ? 'verified' : 'failed',
      masked_identifier: maskBvn(bvn),
      verified_name: fullName,
      provider_reference: null,
      failure_reason: isVerified
        ? null
        : `name=${nameMatch}, dob=${dobMatch}, mobile=${mobileMatch}`,
      verified_at: isVerified ? new Date().toISOString() : null,
    })

    await supabase
      .from('profiles')
      .update({
        identity_verification_status: isVerified ? 'verified' : 'unverified',
      })
      .eq('id', userId)

    return NextResponse.json({
      success: true,
      verified: isVerified,
      message: isVerified
        ? 'BVN verification successful.'
        : 'BVN details do not fully match.',
      data: {
        maskedBvn: maskBvn(bvn),
        nameMatch,
        nameMatchPercentage,
        dobMatch,
        mobileMatch,
      },
    })
  } catch (error) {
    console.error('verify-bvn error:', error)

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : 'Something went wrong while verifying BVN.',
      },
      { status: 500 }
    )
  }
}