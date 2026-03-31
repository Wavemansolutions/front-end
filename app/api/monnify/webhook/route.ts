import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getMonnifyClient } from '@/lib/monnify/client'
import { MonnifyWebhookPayload } from '@/lib/monnify/types'

export async function POST(request: NextRequest) {
  try {
    const payload = (await request.json()) as MonnifyWebhookPayload
    const supabase = await createClient()

    console.log('Monnify webhook received:', payload)

    const paymentReference =
      payload?.eventData?.paymentReference ||
      payload?.eventData?.transactionReference ||
      null

    try {
      if (paymentReference) {
        const monnify = await getMonnifyClient()
        await monnify.get(
          `/api/v2/transactions/${encodeURIComponent(paymentReference)}`
        )
      }
    } catch (verifyError) {
      console.error('Monnify verification failed:', verifyError)
    }

    try {
      await supabase.from('monnify_webhooks').insert({
        event_type: payload?.eventType || null,
        payment_reference: paymentReference,
        payload,
      })
    } catch (dbError) {
      console.error('Failed to save Monnify webhook:', dbError)
    }

    return NextResponse.json({
      success: true,
      message: 'Webhook processed successfully',
    })
  } catch (error) {
    console.error('Monnify webhook error:', error)

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Webhook processing failed',
      },
      { status: 500 }
    )
  }
}