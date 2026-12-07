import { requireApiMfa } from '@/lib/supabase/require-mfa'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  const mfaDenied = await requireApiMfa(request);
  if (mfaDenied) return mfaDenied;

  try {
    const body = await request.json()
    const { phoneNumber, serviceType, packageId, amount } = body

    // Validate input
    if (!phoneNumber || !serviceType || !packageId || !amount) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Mock topup processing
    // In production, integrate with payment gateway and telecom providers
    const topupId = `TOPUP-${Date.now()}`
    const status = Math.random() > 0.05 ? 'success' : 'pending'

    // Store transaction (would use database in production)
    const transaction = {
      id: topupId,
      phoneNumber,
      serviceType,
      packageId,
      amount,
      status,
      timestamp: new Date().toISOString(),
      provider: getProviderForService(serviceType),
    }

    return NextResponse.json({
      success: true,
      transactionId: topupId,
      status,
      message: `Topup ${status === 'success' ? 'successful' : 'pending'}`,
      data: transaction,
    })
  } catch (error) {
    console.error('Topup error:', error)
    return NextResponse.json(
      { error: 'Failed to process topup' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  const mfaDenied = await requireApiMfa(request);
  if (mfaDenied) return mfaDenied;

  try {
    // Return mock topup packages
    const packages = {
      airtime: [
        { id: '1', amount: 100, value: '100 minutes', discount: 0 },
        { id: '2', amount: 500, value: '500 minutes', discount: 2 },
        { id: '3', amount: 1000, value: '1000 minutes', discount: 5 },
        { id: '4', amount: 5000, value: '5000 minutes', discount: 10 },
      ],
      data: [
        { id: '1', amount: 199, value: '1 GB', discount: 0 },
        { id: '2', amount: 499, value: '5 GB', discount: 3 },
        { id: '3', amount: 999, value: '15 GB', discount: 8 },
        { id: '4', amount: 1999, value: '50 GB + SMS Bundle', discount: 15 },
      ],
      cable: [
        { id: '1', amount: 1500, value: 'Monthly (Basic)', discount: 0 },
        { id: '2', amount: 4000, value: 'Quarterly (Premium)', discount: 5 },
        { id: '3', amount: 7500, value: 'Semi-Annual (VIP)', discount: 10 },
        { id: '4', amount: 14000, value: 'Annual (Ultimate)', discount: 15 },
      ],
      electricity: [
        { id: '1', amount: 1000, value: 'Custom Amount', discount: 0 },
        { id: '2', amount: 5000, value: 'Custom Amount', discount: 0 },
        { id: '3', amount: 10000, value: 'Custom Amount', discount: 0 },
        { id: '4', amount: 20000, value: 'Custom Amount', discount: 0 },
      ],
    }

    return NextResponse.json({
      success: true,
      packages,
    })
  } catch (error) {
    console.error('Error fetching packages:', error)
    return NextResponse.json(
      { error: 'Failed to fetch packages' },
      { status: 500 }
    )
  }
}

function getProviderForService(service: string): string {
  const providers: Record<string, string> = {
    airtime: 'MTN, Airtel, Glo, 9Mobile',
    data: 'All Networks',
    cable: 'DSTV, GoTV, Startimes',
    electricity: 'PREPAID Electric',
  }
  return providers[service] || 'Unknown'
}
