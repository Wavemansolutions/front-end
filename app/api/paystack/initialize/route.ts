import { requireApiMfa } from '@/lib/supabase/require-mfa'
import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY;

export async function POST(req: NextRequest) {
  const mfaDenied = await requireApiMfa(req);
  if (mfaDenied) return mfaDenied;

  try {
    console.log('[v0] Paystack initialize request received');
    console.log('[v0] PAYSTACK_SECRET_KEY configured:', !!PAYSTACK_SECRET_KEY);
    
    if (!PAYSTACK_SECRET_KEY) {
      console.error('[v0] PAYSTACK_SECRET_KEY is not set in environment variables');
      return NextResponse.json(
        { error: 'Paystack is not configured. Please add PAYSTACK_SECRET_KEY to your environment variables.' },
        { status: 500 }
      );
    }

    const { userId, customerEmail, amount, customerName } = await req.json();
    console.log('[v0] Request body:', { userId, customerEmail, amount, customerName });

    if (!userId || !customerEmail || !amount) {
      return NextResponse.json(
        { error: 'Missing required fields: userId, customerEmail, amount' },
        { status: 400 }
      );
    }

    const amountInKobo = Math.round(amount * 100);
    console.log('[v0] Calling Paystack API with amount:', amountInKobo, 'kobo');

    // Call Paystack API
    const response = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${PAYSTACK_SECRET_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: customerEmail,
        amount: amountInKobo,
        metadata: {
          userId,
          customerName,
          custom_fields: [
            {
              display_name: 'User ID',
              variable_name: 'user_id',
              value: userId,
            },
          ],
        },
      }),
    });

    const data = await response.json();
    console.log('[v0] Paystack response status:', response.status);

    if (!response.ok) {
      console.error('[v0] Paystack API error:', data);
      return NextResponse.json(
        { error: data.message || 'Paystack API error: ' + JSON.stringify(data) },
        { status: response.status }
      );
    }

    console.log('[v0] Paystack response success:', data.data?.reference);

    // Save transaction to Supabase
    const supabase = await createClient();
    const { error: dbError } = await supabase
      .from('paystack_transactions')
      .insert({
        user_id: userId,
        reference: data.data.reference,
        access_code: data.data.access_code,
        authorization_url: data.data.authorization_url,
        amount: amount,
        status: 'pending',
      });

    if (dbError) {
      console.error('[v0] Database error when saving transaction:', dbError);
      return NextResponse.json(
        { error: 'Failed to save transaction: ' + dbError.message },
        { status: 500 }
      );
    }

    console.log('[v0] Payment initialized successfully:', data.data.reference);
    return NextResponse.json({
      success: true,
      data: {
        authorization_url: data.data.authorization_url,
        access_code: data.data.access_code,
        reference: data.data.reference,
      },
    });
  } catch (error) {
    console.error('[v0] Initialize payment error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { error: 'Failed to initialize payment: ' + errorMessage },
      { status: 500 }
    );
  }
}
