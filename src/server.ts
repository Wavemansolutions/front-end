import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const app: Express = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Supabase client
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Missing Supabase environment variables');
}

const supabase = createClient(supabaseUrl, supabaseKey);

// Paystack configuration
const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY;
const PAYSTACK_PUBLIC_KEY = process.env.PAYSTACK_PUBLIC_KEY;

if (!PAYSTACK_SECRET_KEY || !PAYSTACK_PUBLIC_KEY) {
  console.warn('⚠️  Warning: Missing Paystack configuration variables');
}

// Health check endpoint
app.get('/health', (req: Request, res: Response) => {
  res.status(200).json({ status: 'Backend server is running' });
});

// Initialize Paystack payment endpoint
app.post('/api/paystack/initialize', async (req: Request, res: Response) => {
  try {
    console.log('[v0] Initializing Paystack payment...');

    const { userId, customerEmail, amount, customerName } = req.body;

    if (!userId || !customerEmail || !amount) {
      return res.status(400).json({ error: 'Missing required fields: userId, customerEmail, amount' });
    }

    const amountInKobo = Math.round(amount * 100); // Paystack expects amount in kobo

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

    if (!response.ok) {
      console.error('[v0] Paystack error:', data);
      return res.status(response.status).json({ error: data.message || 'Failed to initialize payment' });
    }

    // Save transaction reference to database
    const { error: dbError } = await supabase
      .from('paystack_transactions')
      .insert({
        user_id: userId,
        reference: data.data.reference,
        access_code: data.data.access_code,
        authorization_url: data.data.authorization_url,
        amount: amount,
        email: customerEmail,
        status: 'pending',
      });

    if (dbError) {
      console.error('[v0] Database error:', dbError);
      return res.status(500).json({ error: 'Failed to save transaction' });
    }

    console.log('[v0] Payment initialized:', data.data.reference);
    res.status(200).json({
      success: true,
      data: {
        authorization_url: data.data.authorization_url,
        access_code: data.data.access_code,
        reference: data.data.reference,
      },
    });
  } catch (error) {
    console.error('[v0] Initialize payment error:', error);
    res.status(500).json({ error: 'Failed to initialize payment' });
  }
});

// Paystack webhook handler
app.post('/api/paystack/webhook', async (req: Request, res: Response) => {
  try {
    console.log('[v0] Paystack webhook received');

    const { reference } = req.body;

    if (!reference) {
      return res.status(400).json({ error: 'Missing reference' });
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
      return res.status(400).json({ error: 'Verification failed' });
    }

    const { data: transaction } = verifyData;

    if (transaction.status !== 'success') {
      console.log('[v0] Payment not successful:', transaction.status);
      return res.status(400).json({ error: 'Payment not successful' });
    }

    // Get user ID from metadata
    const userId = transaction.metadata?.userId;
    const amount = transaction.amount / 100; // Convert from kobo to naira

    if (!userId) {
      console.error('[v0] User ID not found in metadata');
      return res.status(400).json({ error: 'User ID not found' });
    }

    // Update Paystack transaction status
    const { error: updateTxnError } = await supabase
      .from('paystack_transactions')
      .update({
        status: 'success',
        paid_at: new Date().toISOString(),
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
      return res.status(404).json({ error: 'Wallet not found' });
    }

    // Update wallet balance
    const newBalance = (wallet?.balance || 0) + amount;

    const { error: updateWalletError } = await supabase
      .from('wallets')
      .update({ balance: newBalance })
      .eq('user_id', userId);

    if (updateWalletError) {
      console.error('[v0] Failed to update wallet:', updateWalletError);
      return res.status(500).json({ error: 'Failed to update balance' });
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
        paystack_reference: reference,
      });

    console.log('[v0] Webhook processed successfully - wallet updated');
    res.status(200).json({ success: true });
  } catch (error) {
    console.error('[v0] Webhook error:', error);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

// Verify Paystack payment endpoint (for client-side verification)
app.get('/api/paystack/verify/:reference', async (req: Request, res: Response) => {
  try {
    const { reference } = req.params;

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
      return res.status(response.status).json({ error: data.message });
    }

    res.status(200).json({
      success: data.data.status === 'success',
      data: data.data,
    });
  } catch (error) {
    console.error('[v0] Verify payment error:', error);
    res.status(500).json({ error: 'Failed to verify payment' });
  }
});

// Get wallet transactions
app.get('/api/wallet/:userId/transactions', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    const { data, error } = await supabase
      .from('wallet_transactions')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(20);

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    res.status(200).json(data);
  } catch (error) {
    console.error('[v0] Get transactions error:', error);
    res.status(500).json({ error: 'Failed to fetch transactions' });
  }
});

// Get wallet balance
app.get('/api/wallet/:userId/balance', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    const { data, error } = await supabase
      .from('wallets')
      .select('balance')
      .eq('user_id', userId)
      .single();

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    res.status(200).json({ balance: data?.balance || 0 });
  } catch (error) {
    console.error('[v0] Get balance error:', error);
    res.status(500).json({ error: 'Failed to fetch balance' });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`✅ Paystack Backend server running on http://localhost:${PORT}`);
  console.log(`📡 Supabase connected: ${supabaseUrl}`);
});

export default app;
