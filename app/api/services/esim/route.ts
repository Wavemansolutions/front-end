import { requireApiMfa } from '@/lib/supabase/require-mfa'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  const mfaDenied = await requireApiMfa(request);
  if (mfaDenied) return mfaDenied;

  try {
    const activeEsims = [
      {
        id: '1',
        iccid: '8914*****12345',
        phoneNumber: '+44 7700 900001',
        country: 'United Kingdom',
        carrier: 'Vodafone',
        dataUsed: 2.5,
        dataTotal: 10,
        validity: '30 days',
        status: 'active',
        activatedDate: '2024-01-25',
      },
      {
        id: '2',
        iccid: '8914*****12346',
        phoneNumber: '+33 6 12 34 56 78',
        country: 'France',
        carrier: 'Orange',
        dataUsed: 5.2,
        dataTotal: 15,
        validity: '60 days',
        status: 'active',
        activatedDate: '2024-01-20',
      },
    ]

    const availablePlans = [
      { id: '1', country: 'United Kingdom', carrier: 'Vodafone', dataAmount: '10 GB', validity: '30 days', price: 29.99, coverage: ['4G', '5G'] },
      { id: '2', country: 'France', carrier: 'Orange', dataAmount: '15 GB', validity: '60 days', price: 39.99, coverage: ['4G', '5G'] },
      { id: '3', country: 'Germany', carrier: 'Telekom', dataAmount: '12 GB', validity: '30 days', price: 34.99, coverage: ['4G', '5G', 'WiFi'] },
      { id: '4', country: 'Italy', carrier: 'TIM', dataAmount: '8 GB', validity: '30 days', price: 24.99, coverage: ['4G'] },
      { id: '5', country: 'Spain', carrier: 'Movistar', dataAmount: '10 GB', validity: '30 days', price: 27.99, coverage: ['4G', '5G'] },
      { id: '6', country: 'Japan', carrier: 'SoftBank', dataAmount: '20 GB', validity: '30 days', price: 49.99, coverage: ['4G', '5G'] },
    ]

    return NextResponse.json({
      activeEsims,
      availablePlans,
      totalActive: activeEsims.filter(e => e.status === 'active').length,
      totalDataUsed: activeEsims.reduce((sum, e) => sum + e.dataUsed, 0),
    })
  } catch (error) {
    console.error('eSIM API Error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch eSIM data' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  const mfaDenied = await requireApiMfa(request);
  if (mfaDenied) return mfaDenied;

  try {
    const body = await request.json()
    const { action, planId } = body

    if (action === 'purchase') {
      return NextResponse.json({
        success: true,
        message: 'eSIM plan purchased successfully',
        iccid: '8914' + Math.random().toString().slice(2, 8) + Math.random().toString().slice(2, 8),
        status: 'pending_activation',
      })
    }

    if (action === 'activate') {
      return NextResponse.json({
        success: true,
        message: 'eSIM activated successfully',
        phoneNumber: '+' + Math.floor(Math.random() * 9000000000 + 1000000000),
      })
    }

    return NextResponse.json(
      { error: 'Invalid action' },
      { status: 400 }
    )
  } catch (error) {
    console.error('eSIM Purchase Error:', error)
    return NextResponse.json(
      { error: 'Failed to process request' },
      { status: 500 }
    )
  }
}
