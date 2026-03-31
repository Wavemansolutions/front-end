'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

interface Flight {
  id: string
  airline: string
  departure: string
  arrival: string
  departureTime: string
  arrivalTime: string
  duration: string
  price: number
  seats: number
  status: string
}

interface Booking {
  id: string
  pnr: string
  flight: string
  route: string
  date: string
  passengers: number
  totalCost: number
  status: 'confirmed' | 'pending' | 'cancelled'
  bookingDate: string
}

const airlines = [
  { id: 1, name: 'Emirates', code: 'EK', logo: '✈️' },
  { id: 2, name: 'British Airways', code: 'BA', logo: '✈️' },
  { id: 3, name: 'Lufthansa', code: 'LH', logo: '✈️' },
  { id: 4, name: 'Air France', code: 'AF', logo: '✈️' },
  { id: 5, name: 'Turkish Airlines', code: 'TK', logo: '✈️' },
  { id: 6, name: 'Qatar Airways', code: 'QR', logo: '✈️' },
]

const availableFlights: Flight[] = [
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
  {
    id: 'FL004',
    airline: 'Air France',
    departure: 'LAX',
    arrival: 'CDG',
    departureTime: '11:00 PM',
    arrivalTime: '08:30 AM+1',
    duration: '11h',
    price: 580,
    seats: 5,
    status: 'delayed',
  },
  {
    id: 'FL005',
    airline: 'Turkish Airlines',
    departure: 'JFK',
    arrival: 'IST',
    departureTime: '07:30 PM',
    arrivalTime: '10:00 AM+1',
    duration: '10h 30m',
    price: 520,
    seats: 20,
    status: 'on-time',
  },
]

const myBookings: Booking[] = [
  {
    id: 'BK001',
    pnr: 'EK7K2J',
    flight: 'Emirates EK101',
    route: 'LAX -> JFK',
    date: '2026-03-15',
    passengers: 2,
    totalCost: 900,
    status: 'confirmed',
    bookingDate: '2026-02-10',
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
    bookingDate: '2026-02-01',
  },
  {
    id: 'BK003',
    pnr: 'LH3K8X',
    flight: 'Lufthansa LH715',
    route: 'ORD -> FRA',
    date: '2025-12-20',
    passengers: 3,
    totalCost: 1650,
    status: 'confirmed',
    bookingDate: '2025-11-15',
  },
]

export default function FlightsPage() {
  const [tripType, setTripType] = useState<'round-trip' | 'one-way'>('round-trip')
  const [selectedFlight, setSelectedFlight] = useState<string | null>(null)
  const [passengers, setPassengers] = useState(1)
  const [cabinClass, setCabinClass] = useState('economy')

  const confirmedBookings = myBookings.filter(b => b.status === 'confirmed')
  const upcomingFlights = myBookings.filter(b => new Date(b.date) > new Date())
  const totalSpent = myBookings.reduce((sum, b) => sum + b.totalCost, 0)

  return (
    <div className="p-8">
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-white mb-2">Flight Bookings</h1>
        <p className="text-slate-400">Search, book, and manage your flights</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card className="bg-slate-800 border-slate-700">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-300">Total Bookings</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-white">{myBookings.length}</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-slate-700">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-300">Upcoming Flights</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-white">{upcomingFlights.length}</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-slate-700">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-300">Total Spent</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-white">${totalSpent}</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-slate-700">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-300">Miles Earned</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-white">24,500</p>
          </CardContent>
        </Card>
      </div>

      {/* Search Flights */}
      <Card className="bg-slate-800 border-slate-700 mb-8">
        <CardHeader>
          <CardTitle className="text-white">Search Flights</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Trip Type Selection */}
          <div>
            <label className="block text-sm font-medium text-slate-200 mb-3">Trip Type</label>
            <div className="flex gap-4">
              <button
                onClick={() => setTripType('round-trip')}
                className={`px-4 py-2 rounded-lg border transition-all ${
                  tripType === 'round-trip'
                    ? 'border-blue-500 bg-blue-500/10 text-blue-400'
                    : 'border-slate-600 bg-slate-700/50 text-slate-300 hover:border-slate-500'
                }`}
              >
                Round Trip
              </button>
              <button
                onClick={() => setTripType('one-way')}
                className={`px-4 py-2 rounded-lg border transition-all ${
                  tripType === 'one-way'
                    ? 'border-blue-500 bg-blue-500/10 text-blue-400'
                    : 'border-slate-600 bg-slate-700/50 text-slate-300 hover:border-slate-500'
                }`}
              >
                One Way
              </button>
            </div>
          </div>

          {/* Cabin Class Selection */}
          <div>
            <label className="block text-sm font-medium text-slate-200 mb-3">Cabin Class</label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {['economy', 'premium', 'business', 'first'].map((cabin) => (
                <button
                  key={cabin}
                  onClick={() => setCabinClass(cabin)}
                  className={`p-3 rounded-lg border transition-all text-center ${
                    cabinClass === cabin
                      ? 'border-blue-500 bg-blue-500/10 text-blue-400'
                      : 'border-slate-600 bg-slate-700/50 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  <p className="capitalize font-medium text-sm">{cabin}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Passengers Selection */}
          <div>
            <label className="block text-sm font-medium text-slate-200 mb-3">Number of Passengers</label>
            <div className="flex items-center gap-4">
              <button
                onClick={() => setPassengers(Math.max(1, passengers - 1))}
                className="px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white hover:bg-slate-600"
              >
                -
              </button>
              <input
                type="number"
                min="1"
                max="9"
                value={passengers}
                onChange={(e) => setPassengers(Math.max(1, Math.min(9, parseInt(e.target.value) || 1)))}
                className="w-16 px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white text-center"
              />
              <button
                onClick={() => setPassengers(Math.min(9, passengers + 1))}
                className="px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white hover:bg-slate-600"
              >
                +
              </button>
            </div>
          </div>

          <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 text-base">
            Search Flights
          </Button>
        </CardContent>
      </Card>

      {/* Available Flights */}
      <Card className="bg-slate-800 border-slate-700 mb-8">
        <CardHeader>
          <CardTitle className="text-white">Available Flights</CardTitle>
          <CardDescription className="text-slate-400">Showing flights for your selected route</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {availableFlights.map((flight) => (
              <div
                key={flight.id}
                className="p-4 bg-slate-700/50 border border-slate-600 rounded-lg hover:border-slate-500 transition-colors"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4 items-center">
                  {/* Airline */}
                  <div>
                    <p className="text-xs text-slate-400">Airline</p>
                    <p className="text-white font-medium">{flight.airline}</p>
                  </div>

                  {/* Departure */}
                  <div>
                    <p className="text-xs text-slate-400">Departure</p>
                    <p className="text-white font-medium">{flight.departure}</p>
                    <p className="text-xs text-slate-300">{flight.departureTime}</p>
                  </div>

                  {/* Arrival */}
                  <div>
                    <p className="text-xs text-slate-400">Arrival</p>
                    <p className="text-white font-medium">{flight.arrival}</p>
                    <p className="text-xs text-slate-300">{flight.arrivalTime}</p>
                  </div>

                  {/* Duration */}
                  <div>
                    <p className="text-xs text-slate-400">Duration</p>
                    <p className="text-white font-medium">{flight.duration}</p>
                    <p className={`text-xs font-semibold ${flight.status === 'delayed' ? 'text-orange-400' : 'text-emerald-400'}`}>
                      {flight.status === 'delayed' ? 'Delayed' : 'On Time'}
                    </p>
                  </div>

                  {/* Price */}
                  <div>
                    <p className="text-xs text-slate-400">Price</p>
                    <p className="text-lg font-bold text-emerald-400">${flight.price}</p>
                    <p className="text-xs text-slate-400">{flight.seats} seats</p>
                  </div>

                  {/* Book Button */}
                  <Button
                    onClick={() => setSelectedFlight(flight.id)}
                    className="bg-blue-600 hover:bg-blue-700 text-white w-full"
                  >
                    Select
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* My Bookings */}
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white">My Flight Bookings</CardTitle>
          <CardDescription className="text-slate-400">Your complete flight booking history</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {myBookings.map((booking) => (
              <div
                key={booking.id}
                className="p-4 bg-slate-700/50 border border-slate-600 rounded-lg hover:border-slate-500 transition-colors"
              >
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <div>
                        <p className="text-white font-bold">{booking.flight}</p>
                        <p className="text-xs text-slate-400">PNR: {booking.pnr}</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                      <div>
                        <p className="text-slate-400">Route</p>
                        <p className="text-slate-200">{booking.route}</p>
                      </div>
                      <div>
                        <p className="text-slate-400">Date</p>
                        <p className="text-slate-200">{new Date(booking.date).toLocaleDateString()}</p>
                      </div>
                      <div>
                        <p className="text-slate-400">Passengers</p>
                        <p className="text-slate-200">{booking.passengers}</p>
                      </div>
                      <div>
                        <p className="text-slate-400">Total Cost</p>
                        <p className="text-emerald-400 font-semibold">${booking.totalCost}</p>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        booking.status === 'confirmed'
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : booking.status === 'pending'
                          ? 'bg-orange-500/20 text-orange-400'
                          : 'bg-red-500/20 text-red-400'
                      }`}
                    >
                      {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
                    </span>
                    <Button variant="outline" size="sm" className="border-slate-600 text-slate-300 hover:bg-slate-600">
                      Manage
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
