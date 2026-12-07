import { requireApiMfa } from '@/lib/supabase/require-mfa'
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const mfaDenied = await requireApiMfa(request);
  if (mfaDenied) return mfaDenied;

  try {
    // Mock wallet data - in production, fetch from database
    const walletData = {
      balance: 2450.75,
      currency: '$',
      totalSpent: 1249.99,
      lastTopUp: '2026-02-15',
      lowBalanceAlert: false,
    };

    return NextResponse.json(walletData);
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch wallet data' },
      { status: 500 }
    );
  }
}
