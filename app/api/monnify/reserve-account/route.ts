import { requireApiMfa } from '@/lib/supabase/require-mfa'
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

const MONNIFY_API_KEY = process.env.MONNIFY_API_KEY
const MONNIFY_API_SECRET = process.env.MONNIFY_API_SECRET
const MONNIFY_ACCOUNT_NUMBER = process.env.MONNIFY_ACCOUNT_NUMBER
const MONNIFY_CONTRACT_CODE = process.env.MONNIFY_CONTRACT_CODE
const MONNIFY_BASE_URL = process.env.MONNIFY_BASE_URL || 'https://api.monnify.com'

export async function POST(request: NextRequest) {
  const mfaDenied = await requireApiMfa(request);
  if (mfaDenied) return mfaDenied;

  try {
    // Validate environment variables
    if (!MONNIFY_API_KEY || !MONNIFY_API_SECRET || !MONNIFY_ACCOUNT_NUMBER) {
      console.log('[v0] Missing Monnify configuration')
      return NextResponse.json(
        { error: 'Missing Monnify configuration (API_KEY, API_SECRET, or ACCOUNT_NUMBER)' },
        { status: 500 }
      )
    }

    // Get authenticated user
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    console.log('[v0] Creating Monnify virtual account for user:', user.id)

    // Get user profile for name and email
    const { data: profile } = await supabase
      .from('profiles')
      .select('full_name, email')
      .eq('id', user.id)
      .single()

    const accountName = profile?.full_name || user.email || 'Customer'
    const customerEmail = profile?.email || user.email

    // Create auth header for Monnify
    const credentials = `${MONNIFY_API_KEY}:${MONNIFY_API_SECRET}`
    const encodedCredentials = Buffer.from(credentials).toString('base64')

    // Call Monnify API to reserve account
    const response = await fetch(`${MONNIFY_BASE_URL}/api/v1/bank-transfer/reserved-accounts`, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${encodedCredentials}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        accountReference: `USER_${user.id.substring(0, 8)}`,
        accountName: accountName,
        currencyCode: 'NGN',
        contractCode: MONNIFY_CONTRACT_CODE,
        customerEmail: customerEmail,
        customerName: accountName,
        incomeSplitConfig: null,
        preferredBanks: [],
      }),
    })

    const data = await response.json()
    console.log('[v0] Monnify response:', data)

    if (!response.ok) {
      console.log('[v0] Monnify error:', data)
      return NextResponse.json(
        { error: data.message || 'Failed to create virtual account' },
        { status: response.status }
      )
    }

    // Store account in Supabase
    const { error: dbError } = await supabase
      .from('monnify_accounts')
      .upsert({
        user_id: user.id,
        account_number: data.responseBody.accountNumber,
        account_name: data.responseBody.accountName,
        bank_code: data.responseBody.bankCode,
        bank_name: data.responseBody.bankName,
        reservation_reference: data.responseBody.reservationReference,
        status: 'active',
      }, {
        onConflict: 'user_id',
      })

    if (dbError) {
      console.log('[v0] Database error:', dbError)
      return NextResponse.json(
        { error: 'Failed to store account details' },
        { status: 500 }
      )
    }

    console.log('[v0] Virtual account created successfully')
    return NextResponse.json({
      account: {
        account_number: data.responseBody.accountNumber,
        account_name: data.responseBody.accountName,
        bank_code: data.responseBody.bankCode,
        bank_name: data.responseBody.bankName,
        reservation_reference: data.responseBody.reservationReference,
      },
    })
  } catch (error) {
    console.log('[v0] Error creating virtual account:', error)
    return NextResponse.json(
      { error: (error as Error).message || 'Internal server error' },
      { status: 500 }
    )
  }
}
