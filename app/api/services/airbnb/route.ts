import { requireApiMfa } from '@/lib/supabase/require-mfa'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  const mfaDenied = await requireApiMfa(request);
  if (mfaDenied) return mfaDenied;

  try {
    const listings = [
      {
        id: 'AIR001',
        name: 'Cozy Manhattan Apartment',
        location: 'New York, USA',
        price: 150,
        rating: 4.8,
        reviews: 127,
        bedrooms: 2,
        bathrooms: 1,
        guests: 4,
        type: 'Apartment',
        amenities: ['WiFi', 'Kitchen', 'AC', 'Washer'],
      },
      {
        id: 'AIR002',
        name: 'Beach House in Bali',
        location: 'Bali, Indonesia',
        price: 85,
        rating: 4.9,
        reviews: 89,
        bedrooms: 3,
        bathrooms: 2,
        guests: 6,
        type: 'House',
        amenities: ['Pool', 'WiFi', 'Kitchen', 'AC', 'Beach Access'],
      },
      {
        id: 'AIR003',
        name: 'Parisian Studio',
        location: 'Paris, France',
        price: 120,
        rating: 4.7,
        reviews: 156,
        bedrooms: 1,
        bathrooms: 1,
        guests: 2,
        type: 'Studio',
        amenities: ['WiFi', 'Kitchen', 'Balcony', 'Elevator'],
      },
    ]

    const myBookings = [
      {
        id: 'BK001',
        listing: 'Cozy Manhattan Apartment',
        location: 'New York, USA',
        checkIn: '2026-03-20',
        checkOut: '2026-03-25',
        guests: 2,
        totalCost: 750,
        status: 'confirmed',
        nights: 5,
      },
      {
        id: 'BK002',
        listing: 'Beach House in Bali',
        location: 'Bali, Indonesia',
        checkIn: '2026-04-05',
        checkOut: '2026-04-15',
        guests: 4,
        totalCost: 850,
        status: 'pending',
        nights: 10,
      },
    ]

    return NextResponse.json({
      success: true,
      listings,
      myBookings,
      totalBookings: myBookings.length,
      totalSpent: myBookings.reduce((sum, b) => sum + b.totalCost, 0),
      upcomingStays: myBookings.filter(b => new Date(b.checkIn) > new Date()).length,
      totalNights: myBookings.reduce((sum, b) => sum + b.nights, 0),
    })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch Airbnb data' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const mfaDenied = await requireApiMfa(request);
  if (mfaDenied) return mfaDenied;

  try {
    const body = await request.json()
    const { listingId, checkInDate, checkOutDate, guests } = body

    if (!listingId || !checkInDate || !checkOutDate || !guests) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const checkIn = new Date(checkInDate)
    const checkOut = new Date(checkOutDate)
    const nights = Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24))

    const bookingId = `BK-${Date.now()}`
    const estimatedPrice = nights * 120 // Mock pricing

    return NextResponse.json({
      success: true,
      message: 'Accommodation booking confirmed',
      bookingId,
      listingId,
      checkInDate,
      checkOutDate,
      guests,
      nights,
      estimatedPrice,
      status: 'confirmed',
      confirmationEmail: 'Confirmation sent to your email',
    })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to book accommodation' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  const mfaDenied = await requireApiMfa(request);
  if (mfaDenied) return mfaDenied;

  try {
    const body = await request.json()
    const { bookingId, action } = body

    if (action === 'cancel') {
      return NextResponse.json({
        success: true,
        message: 'Booking cancelled successfully',
        bookingId,
        refundStatus: 'Refund will be processed within 3-5 business days',
        status: 'cancelled',
      })
    }

    if (action === 'modify') {
      return NextResponse.json({
        success: true,
        message: 'Booking modification initiated',
        bookingId,
        status: 'pending-modification',
      })
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to modify booking' }, { status: 500 })
  }
}
