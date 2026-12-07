import { requireApiMfa } from '@/lib/supabase/require-mfa'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  const mfaDenied = await requireApiMfa(request);
  if (mfaDenied) return mfaDenied;

  try {
    // Mock giftcard data
    const giftcards = [
      {
        id: 'GC001',
        brand: 'Amazon',
        denomination: 100,
        expiryDate: '2026-12-31',
        status: 'active',
        pinCode: '****-****-****-5678',
        purchaseDate: '2026-02-15',
      },
      {
        id: 'GC002',
        brand: 'Google Play',
        denomination: 50,
        expiryDate: '2026-08-31',
        status: 'active',
        pinCode: '****-****-****-1234',
        purchaseDate: '2026-01-20',
      },
      {
        id: 'GC003',
        brand: 'Netflix',
        denomination: 30,
        expiryDate: '2025-12-31',
        status: 'expired',
        pinCode: '****-****-****-9876',
        purchaseDate: '2025-12-01',
      },
    ]

    const brands = [
      { id: 1, name: 'Amazon', category: 'Shopping', discount: '5%' },
      { id: 2, name: 'Google Play', category: 'Gaming', discount: '3%' },
      { id: 3, name: 'iTunes', category: 'Entertainment', discount: '4%' },
      { id: 4, name: 'Netflix', category: 'Streaming', discount: '2%' },
      { id: 5, name: 'Spotify', category: 'Music', discount: '3%' },
      { id: 6, name: 'PlayStation Store', category: 'Gaming', discount: '4%' },
    ]

    return NextResponse.json({
      success: true,
      giftcards,
      brands,
      totalSpent: giftcards.reduce((sum, gc) => sum + gc.denomination, 0),
      activeCount: giftcards.filter(gc => gc.status === 'active').length,
    })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch giftcard data' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const mfaDenied = await requireApiMfa(request);
  if (mfaDenied) return mfaDenied;

  try {
    const body = await request.json()
    const { brand, denomination, quantity } = body

    if (!brand || !denomination || !quantity) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const totalCost = denomination * quantity

    return NextResponse.json({
      success: true,
      message: `Successfully purchased ${quantity} ${brand} giftcard(s) for $${totalCost}`,
      orderId: `GCO-${Date.now()}`,
      totalCost,
      transactionId: `TXN-${Math.random().toString(36).substring(7).toUpperCase()}`,
      status: 'completed',
    })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to process giftcard purchase' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  const mfaDenied = await requireApiMfa(request);
  if (mfaDenied) return mfaDenied;

  try {
    const body = await request.json()
    const { giftcardId, action } = body

    if (action === 'redeem') {
      return NextResponse.json({
        success: true,
        message: 'Giftcard redeemed successfully',
        giftcardId,
        status: 'used',
      })
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update giftcard' }, { status: 500 })
  }
}
