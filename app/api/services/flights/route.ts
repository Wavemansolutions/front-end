import { requireApiMfa } from '@/lib/supabase/require-mfa'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  const mfaDenied = await requireApiMfa(request);
  if (mfaDenied) return mfaDenied;

  try {
    const availableFlights = [
      {
        id: 'FL001',
        airline: 'Emirates',
        departure: 'LAX',
        arrival: 'JFK',
        departureTime: '10:30 AM',
        arrivalTime: '06:45 PM',
        duration: '5h 15m',
        price: 450,
        seats: 8,
        status: 'on-time',
      },
      {
        id: 'FL002',
        airline: 'British Airways',
        departure: 'LAX',
        arrival: 'LHR',
        departureTime: '02:00 PM',
        arrivalTime: '09:30 AM+1',
        duration: '10h 30m',
        price: 650,
        seats: 12,
        status: 'on-time',
      },
      {
        id: 'FL003',
        airline: 'Lufthansa',
        departure: 'JFK',
        arrival: 'FRA',
        departureTime: '08:15 AM',
        arrivalTime: '09:45 PM',
        duration: '9h 30m',
        price: 550,
        seats: 15,
        status: 'on-time',
      },
    ]

    const myBookings = [
      {
        id: 'BK001',
        pnr: 'EK7K2J',
        flight: 'Emirates EK101',
        route: 'LAX -> JFK',
        date: '2026-03-15',
        passengers: 2,
        totalCost: 900,
        status: 'confirmed',
      },
      {
        id: 'BK002',
        pnr: 'BA9M5P',
        flight: 'British Airways BA288',
        route: 'JFK -> LHR',
        date: '2026-04-02',
        passengers: 1,
        totalCost: 650,
        status: 'pending',
      },
    ]

    return NextResponse.json({
      success: true,
      availableFlights,
      myBookings,
      totalBookings: myBookings.length,
      totalSpent: myBookings.reduce((sum, b) => sum + b.totalCost, 0),
      upcomingFlights: myBookings.filter(b => new Date(b.date) > new Date()).length,
    })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch flight data' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const mfaDenied = await requireApiMfa(request);
  if (mfaDenied) return mfaDenied;

  try {
    const body = await request.json()
    const { flightId, passengers, cabinClass } = body

    if (!flightId || !passengers) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const pnr = Math.random().toString(36).substring(7).toUpperCase()
    const bookingId = `BK-${Date.now()}`

    return NextResponse.json({
      success: true,
      message: 'Flight booked successfully',
      bookingId,
      pnr,
      flightId,
      passengers,
      cabinClass: cabinClass || 'economy',
      status: 'confirmed',
      confirmationEmail: 'Confirmation sent to your email',
    })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to book flight' }, { status: 500 })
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
        message: 'Flight booking cancelled successfully',
        bookingId,
        refund: 'Refund will be processed within 5-7 business days',
        status: 'cancelled',
      })
    }

    if (action === 'modify') {
      return NextResponse.json({
        success: true,
        message: 'Flight booking modification initiated',
        bookingId,
        status: 'pending-modification',
      })
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to modify flight booking' }, { status: 500 })
  }
}
