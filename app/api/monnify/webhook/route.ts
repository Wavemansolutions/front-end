import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getMonnifyClient } from '@/lib/monnify/client';
import { MonnifyWebhookPayload } from '@/lib/monnify/types';

export async function POST(request: NextRequest) {
  try {
    console.log('[v0] Webhook received');

    // Verify webhook signature
    const signature = request.headers.get('monnify-signature') || '';
    const body = await request.text();

    const monnifyClient = getMonnifyClient();
    const isValid = await monnifyClient.validateWebhook(signature, body);

    if (!isValid) {
      console.log('[v0] Invalid webhook signature');
      return NextResponse.json(
        { error: 'Invalid signature' },
        { status: 401 }
      );
    }

    const payload: MonnifyWebhookPayload = JSON.parse(body);
    console.log('[v0] Webhook verified:', payload.eventType);

    // Handle payment notification
    if (payload.eventType === 'INCOMING_TRANSFER_RECEIVED') {
      const supabase = await createClient();

      // Find user by monnify account
      const { data: account } = await supabase
        .from('monnify_accounts')
        .select('user_id')
        .eq('account_number', payload.eventData.reservedAccountNumber)
        .single();

      if (!account) {
        console.log('[v0] Account not found for:', payload.eventData.reservedAccountNumber);
        return NextResponse.json({ status: 'error' }, { status: 404 });
      }

      // Check if transaction already processed (idempotency)
      const { data: existingTransaction } = await supabase
        .from('wallet_transactions')
        .select('id')
        .eq('monnify_reference', payload.eventData.transactionReference)
        .single();

      if (existingTransaction) {
        console.log('[v0] Transaction already processed');
        return NextResponse.json({ status: 'success' });
      }

      // Update wallet balance
      const { data: wallet, error: walletError } = await supabase
        .from('wallets')
        .select('balance')
        .eq('user_id', account.user_id)
        .single();

      if (walletError) {
        console.log('[v0] Wallet not found:', walletError);
        return NextResponse.json({ status: 'error' }, { status: 404 });
      }

      const newBalance = (wallet?.balance || 0) + payload.eventData.amountPaid;

      const { error: updateError } = await supabase
        .from('wallets')
        .update({ balance: newBalance })
        .eq('user_id', account.user_id);

      if (updateError) {
        console.log('[v0] Failed to update wallet:', updateError);
        return NextResponse.json({ status: 'error' }, { status: 500 });
      }

      // Record transaction
      const { error: transactionError } = await supabase
        .from('wallet_transactions')
        .insert([
          {
            user_id: account.user_id,
            amount: payload.eventData.amountPaid,
            type: 'credit',
            status: 'completed',
            description: `Transfer from ${payload.eventData.payerName || 'Bank Transfer'}`,
            monnify_reference: payload.eventData.transactionReference,
          },
        ]);

      if (transactionError) {
        console.log('[v0] Failed to record transaction:', transactionError);
        return NextResponse.json({ status: 'error' }, { status: 500 });
      }

      console.log('[v0] Payment processed successfully:', payload.eventData.amountPaid);
    }

    return NextResponse.json({ status: 'success' });
  } catch (error) {
    console.log('[v0] Webhook processing error:', error);
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 }
    );
  }
}
