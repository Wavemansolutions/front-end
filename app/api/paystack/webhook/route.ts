import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY;

export async function POST(req: NextRequest) {
  try {
    if (!PAYSTACK_SECRET_KEY) {
      return NextResponse.json(
        { error: 'Paystack configuration missing' },
        { status: 500 }
      );
    }

    const { reference } = await req.json();

    if (!reference) {
      return NextResponse.json(
        { error: 'Missing reference' },
        { status: 400 }
      );
    }

    // Verify payment with Paystack
    const verifyResponse = await fetch(
      `https://api.paystack.co/transaction/verify/${reference}`,
      {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${PAYSTACK_SECRET_KEY}`,
        },
      }
    );

    const verifyData = await verifyResponse.json();

    if (!verifyResponse.ok || !verifyData.data) {
      console.error('[v0] Paystack verification failed:', verifyData);
      return NextResponse.json(
        { error: 'Verification failed' },
        { status: 400 }
      );
    }

    const { data: transaction } = verifyData;

    if (transaction.status !== 'success') {
      console.log('[v0] Payment not successful:', transaction.status);
      return NextResponse.json(
        { error: 'Payment not successful' },
        { status: 400 }
      );
    }

    // Get user ID from metadata
    const userId = transaction.metadata?.userId;
    const amount = transaction.amount / 100; // Convert from kobo to naira

    if (!userId) {
      console.error('[v0] User ID not found in metadata');
      return NextResponse.json(
        { error: 'User ID not found' },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    // Update Paystack transaction status
    const { error: updateTxnError } = await supabase
      .from('paystack_transactions')
      .update({
        status: 'success',
        webhook_received_at: new Date().toISOString(),
      })
      .eq('reference', reference);

    if (updateTxnError) {
      console.error('[v0] Failed to update transaction:', updateTxnError);
    }

    // Get current wallet balance
    const { data: wallet, error: walletError } = await supabase
      .from('wallets')
      .select('balance')
      .eq('user_id', userId)
      .single();

    if (walletError) {
      console.error('[v0] Wallet not found:', walletError);
      return NextResponse.json(
        { error: 'Wallet not found' },
        { status: 404 }
      );
    }

    // Update wallet balance
    const newBalance = (wallet?.balance || 0) + amount;

    const { error: updateWalletError } = await supabase
      .from('wallets')
      .update({ balance: newBalance })
      .eq('user_id', userId);

    if (updateWalletError) {
      console.error('[v0] Failed to update wallet:', updateWalletError);
      return NextResponse.json(
        { error: 'Failed to update balance' },
        { status: 500 }
      );
    }

    // Record transaction
    await supabase
      .from('wallet_transactions')
      .insert({
        user_id: userId,
        amount: amount,
        type: 'credit',
        status: 'completed',
        description: `Payment via Paystack (${reference})`,
        reference: reference,
        paystack_transaction_id: reference,
      });

    console.log('[v0] Webhook processed successfully - wallet updated');
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[v0] Webhook error:', error);
    return NextResponse.json(
      { error: 'Webhook processing failed' },
      { status: 500 }
    );
  }
}
