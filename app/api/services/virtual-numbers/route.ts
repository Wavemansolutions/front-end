import { requireApiMfa } from '@/lib/supabase/require-mfa'
import { NextRequest, NextResponse } from 'next/server'

interface VirtualNumber {
  id: string
  number: string
  country: string
  countryCode: string
  type: 'local' | 'international' | 'tollfree'
  monthlyRate: number
  available: boolean
}

// Mock available numbers by country
const availableNumbers: Record<string, VirtualNumber[]> = {
  US: [
    { id: '1', number: '+1 (555) 100-2001', country: 'United States', countryCode: 'US', type: 'local', monthlyRate: 9.99, available: true },
    { id: '2', number: '+1 (555) 100-2002', country: 'United States', countryCode: 'US', type: 'local', monthlyRate: 9.99, available: true },
    { id: '3', number: '+1 (800) 555-1234', country: 'United States (Toll-Free)', countryCode: 'US', type: 'tollfree', monthlyRate: 19.99, available: true },
  ],
  UK: [
    { id: '4', number: '+44 (208) 123-4568', country: 'United Kingdom', countryCode: 'UK', type: 'local', monthlyRate: 12.99, available: true },
    { id: '5', number: '+44 (208) 123-4569', country: 'United Kingdom', countryCode: 'UK', type: 'local', monthlyRate: 12.99, available: true },
  ],
  CA: [
    { id: '6', number: '+1 (416) 123-4567', country: 'Canada', countryCode: 'CA', type: 'local', monthlyRate: 10.99, available: true },
    { id: '7', number: '+1 (416) 123-4568', country: 'Canada', countryCode: 'CA', type: 'local', monthlyRate: 10.99, available: true },
  ],
  AU: [
    { id: '8', number: '+61 (2) 9123 4567', country: 'Australia', countryCode: 'AU', type: 'local', monthlyRate: 11.99, available: true },
    { id: '9', number: '+61 (2) 9123 4568', country: 'Australia', countryCode: 'AU', type: 'local', monthlyRate: 11.99, available: true },
  ],
  DE: [
    { id: '10', number: '+49 (30) 123456789', country: 'Germany', countryCode: 'DE', type: 'local', monthlyRate: 13.99, available: true },
    { id: '11', number: '+49 (30) 987654321', country: 'Germany', countryCode: 'DE', type: 'local', monthlyRate: 13.99, available: true },
  ],
  FR: [
    { id: '12', number: '+33 (1) 4123 4567', country: 'France', countryCode: 'FR', type: 'local', monthlyRate: 14.99, available: true },
    { id: '13', number: '+33 (1) 4123 4568', country: 'France', countryCode: 'FR', type: 'local', monthlyRate: 14.99, available: true },
  ],
}

export async function POST(request: NextRequest) {
  const mfaDenied = await requireApiMfa(request);
  if (mfaDenied) return mfaDenied;

  try {
    const body = await request.json()
    const { action, data } = body

    if (action === 'purchase-number') {
      const { countryCode, numberId, forwardingNumber, features } = data

      if (!countryCode || !numberId || !forwardingNumber) {
        return NextResponse.json(
          { error: 'Missing required fields' },
          { status: 400 }
        )
      }

      const numbers = availableNumbers[countryCode] || []
      const selectedNumber = numbers.find(n => n.id === numberId)

      if (!selectedNumber) {
        return NextResponse.json(
          { error: 'Number not available' },
          { status: 404 }
        )
      }

      const purchasedNumber = {
        ...selectedNumber,
        status: 'active',
        forwardingNumber,
        features: features || { smsEnabled: true, voiceEnabled: true, faxEnabled: false },
        createdDate: new Date().toISOString(),
        expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      }

      return NextResponse.json({
        success: true,
        number: purchasedNumber,
        message: 'Virtual number purchased successfully',
      })
    }

    if (action === 'update-features') {
      const { numberId, features } = data

      return NextResponse.json({
        success: true,
        message: 'Features updated successfully',
        features,
      })
    }

    return NextResponse.json(
      { error: 'Unknown action' },
      { status: 400 }
    )
  } catch (error) {
    console.error('Virtual Numbers error:', error)
    return NextResponse.json(
      { error: 'Failed to process virtual number request' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  const mfaDenied = await requireApiMfa(request);
  if (mfaDenied) return mfaDenied;

  try {
    const searchParams = request.nextUrl.searchParams
    const country = searchParams.get('country')
    const type = searchParams.get('type')

    if (country) {
      const numbers = availableNumbers[country] || []
      const filtered = type ? numbers.filter(n => n.type === type) : numbers

      return NextResponse.json({
        success: true,
        country,
        count: filtered.length,
        numbers: filtered,
      })
    }

    // Return all countries with availability
    const allNumbers = Object.entries(availableNumbers).reduce(
      (acc, [country, numbers]) => {
        acc[country] = {
          count: numbers.length,
          available: numbers.filter(n => n.available).length,
          sample: numbers[0],
        }
        return acc
      },
      {} as Record<string, any>
    )

    return NextResponse.json({
      success: true,
      countries: allNumbers,
    })
  } catch (error) {
    console.error('Error fetching virtual numbers:', error)
    return NextResponse.json(
      { error: 'Failed to fetch virtual numbers' },
      { status: 500 }
    )
  }
}
