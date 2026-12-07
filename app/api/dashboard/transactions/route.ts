import { requireApiMfa } from '@/lib/supabase/require-mfa'
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const mfaDenied = await requireApiMfa(request);
  if (mfaDenied) return mfaDenied;

  try {
    // Mock transactions data - in production, fetch from database
    const transactionsData = [
      {
        id: '1',
        date: 'Today, 2:45 PM',
        description: 'SMS Bundle Purchase',
        amount: 49.99,
        type: 'debit',
        status: 'completed',
        category: 'SMS',
        paymentMethod: 'Credit Card',
      },
      {
        id: '2',
        date: 'Today, 10:30 AM',
        description: 'Monthly Subscription',
        amount: 299.99,
        type: 'debit',
        status: 'completed',
        category: 'Subscription',
        paymentMethod: 'Auto-pay',
      },
      {
        id: '3',
        date: 'Yesterday, 3:15 PM',
        description: 'Wallet Top-up',
        amount: 500.0,
        type: 'credit',
        status: 'completed',
        category: 'Payment',
        paymentMethod: 'Bank Transfer',
      },
      {
        id: '4',
        date: 'Yesterday, 11:20 AM',
        description: 'International Call Minutes',
        amount: 79.99,
        type: 'debit',
        status: 'completed',
        category: 'Calls',
        paymentMethod: 'Credit Card',
      },
      {
        id: '5',
        date: '2 days ago, 9:00 AM',
        description: 'Refund - Unused Credits',
        amount: 25.50,
        type: 'credit',
        status: 'pending',
        category: 'Refund',
        paymentMethod: 'System',
      },
      {
        id: '6',
        date: '3 days ago, 4:30 PM',
        description: 'Additional Extension Setup',
        amount: 15.00,
        type: 'debit',
        status: 'completed',
        category: 'Setup Fee',
        paymentMethod: 'Credit Card',
      },
    ];

    return NextResponse.json(transactionsData);
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch transactions data' },
      { status: 500 }
    );
  }
}
