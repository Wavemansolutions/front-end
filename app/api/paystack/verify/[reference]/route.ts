import { requireApiMfa } from '@/lib/supabase/require-mfa'
import { NextRequest, NextResponse } from 'next/server';

const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY;

export async function GET(
  req: NextRequest,
  { params }: { params: { reference: string } }
) {
  const mfaDenied = await requireApiMfa(req);
  if (mfaDenied) return mfaDenied;

  try {
    if (!PAYSTACK_SECRET_KEY) {
      return NextResponse.json(
        { error: 'Paystack configuration missing' },
        { status: 500 }
      );
    }

    const { reference } = params;

    const response = await fetch(
      `https://api.paystack.co/transaction/verify/${reference}`,
      {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${PAYSTACK_SECRET_KEY}`,
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { error: data.message },
        { status: response.status }
      );
    }

    return NextResponse.json({
      success: data.data.status === 'success',
      data: data.data,
    });
  } catch (error) {
    console.error('[v0] Verify payment error:', error);
    return NextResponse.json(
      { error: 'Failed to verify payment' },
      { status: 500 }
    );
  }
}
