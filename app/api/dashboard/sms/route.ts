import { requireApiMfa } from '@/lib/supabase/require-mfa'
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const mfaDenied = await requireApiMfa(request);
  if (mfaDenied) return mfaDenied;

  try {
    // Mock SMS data - in production, fetch from database
    const smsData = {
      balance: 4500,
      usedThisMonth: 2100,
      totalLimit: 10000,
      successRate: 99.8,
      averageDeliveryTime: '2.3s',
      lastPurchase: '2026-02-10',
      nextBillingCycle: '2026-02-28',
    };

    return NextResponse.json(smsData);
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch SMS data' },
      { status: 500 }
    );
  }
}
