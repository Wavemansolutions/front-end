import { requireApiMfa } from '@/lib/supabase/require-mfa'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  const mfaDenied = await requireApiMfa(request);
  if (mfaDenied) return mfaDenied;

  try {
    const body = await request.json()
    const { action, data } = body

    if (action === 'create-account') {
      // Create new VoIP account
      const { sipUsername, accountName } = data
      
      if (!sipUsername || !accountName) {
        return NextResponse.json(
          { error: 'Missing required fields' },
          { status: 400 }
        )
      }

      const newAccount = {
        id: `VoIP-${Date.now()}`,
        sipUsername,
        accountName,
        phoneNumber: `+1 (555) ${Math.random().toString().slice(2, 5)}-${Math.random().toString().slice(2, 6)}`,
        status: 'active',
        createdDate: new Date().toISOString(),
        sipServer: 'sip.telecomhub.com',
        sipPort: 5060,
      }

      return NextResponse.json({
        success: true,
        account: newAccount,
      })
    }

    if (action === 'get-call-logs') {
      const { accountId } = data
      
      // Return mock call logs
      const callLogs = [
        { id: '1', direction: 'outbound', number: '+1 (555) 111-1111', duration: 1245, date: '2024-02-15', cost: 0.85 },
        { id: '2', direction: 'inbound', number: '+1 (555) 222-2222', duration: 320, date: '2024-02-15', cost: 0 },
        { id: '3', direction: 'outbound', number: '+1 (555) 333-3333', duration: 2100, date: '2024-02-14', cost: 1.45 },
      ]

      return NextResponse.json({
        success: true,
        callLogs,
      })
    }

    return NextResponse.json(
      { error: 'Unknown action' },
      { status: 400 }
    )
  } catch (error) {
    console.error('VoIP error:', error)
    return NextResponse.json(
      { error: 'Failed to process VoIP request' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  const mfaDenied = await requireApiMfa(request);
  if (mfaDenied) return mfaDenied;

  try {
    const searchParams = request.nextUrl.searchParams
    const type = searchParams.get('type')

    if (type === 'features') {
      return NextResponse.json({
        success: true,
        features: [
          { name: 'Call Recording', available: true },
          { name: 'Call Forwarding', available: true },
          { name: 'Voicemail to Email', available: true },
          { name: 'IVR Setup', available: true },
          { name: 'Conference Bridge', available: true },
          { name: 'Call Analytics', available: true },
          { name: 'Priority Support', available: true },
          { name: 'Multiple Extensions', available: true },
        ],
      })
    }

    // Return mock VoIP accounts
    const accounts = [
      {
        id: '1',
        sipUsername: 'user.john',
        phoneNumber: '+1 (555) 123-4567',
        status: 'active',
        monthly: 29.99,
        minutesUsed: 1240,
        totalMinutes: 3000,
      },
      {
        id: '2',
        sipUsername: 'user.jane',
        phoneNumber: '+1 (555) 987-6543',
        status: 'active',
        monthly: 49.99,
        minutesUsed: 2850,
        totalMinutes: 5000,
      },
    ]

    return NextResponse.json({
      success: true,
      accounts,
    })
  } catch (error) {
    console.error('Error fetching VoIP data:', error)
    return NextResponse.json(
      { error: 'Failed to fetch VoIP data' },
      { status: 500 }
    )
  }
}
