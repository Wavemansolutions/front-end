'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

interface Listing {
  id: string
  name: string
  location: string
  price: number
  rating: number
  reviews: number
  bedrooms: number
  bathrooms: number
  guests: number
  type: string
  image: string
  amenities: string[]
}

interface Booking {
  id: string
  listing: string
  location: string
  checkIn: string
  checkOut: string
  guests: number
  totalCost: number
  status: 'confirmed' | 'pending' | 'cancelled'
  bookingDate: string
  nights: number
}

const listings: Listing[] = [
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
    image: '🏢',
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
    image: '🏠',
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
    image: '🏛️',
    amenities: ['WiFi', 'Kitchen', 'Balcony', 'Elevator'],
  },
  {
    id: 'AIR004',
    name: 'Tokyo Modern Loft',
    location: 'Tokyo, Japan',
    price: 130,
    rating: 4.6,
    reviews: 98,
    bedrooms: 1,
    bathrooms: 1,
    guests: 2,
    type: 'Loft',
    image: '🏗️',
    amenities: ['WiFi', 'Smart TV', 'Kitchen', 'Gym Access'],
  },
  {
    id: 'AIR005',
    name: 'London Townhouse',
    location: 'London, UK',
    price: 140,
    rating: 4.8,
    reviews: 112,
    bedrooms: 3,
    bathrooms: 2,
    guests: 6,
    type: 'Townhouse',
    image: '🏛️',
    amenities: ['WiFi', 'Garden', 'Kitchen', 'Washer', 'Heating'],
  },
]

const myBookings: Booking[] = [
  {
    id: 'BK001',
    listing: 'Cozy Manhattan Apartment',
    location: 'New York, USA',
    checkIn: '2026-03-20',
    checkOut: '2026-03-25',
    guests: 2,
    totalCost: 750,
    status: 'confirmed',
    bookingDate: '2026-02-10',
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
    bookingDate: '2026-02-05',
    nights: 10,
  },
  {
    id: 'BK003',
    listing: 'Parisian Studio',
    location: 'Paris, France',
    checkIn: '2025-12-20',
    checkOut: '2025-12-27',
    guests: 2,
    totalCost: 840,
    status: 'confirmed',
    bookingDate: '2025-11-15',
    nights: 7,
  },
]

export default function AirbnbPage() {
  const [checkInDate, setCheckInDate] = useState('')
  const [checkOutDate, setCheckOutDate] = useState('')
  const [guests, setGuests] = useState(1)
  const [selectedListing, setSelectedListing] = useState<string | null>(null)

  const confirmedBookings = myBookings.filter(b => b.status === 'confirmed')
  const upcomingBookings = myBookings.filter(b => new Date(b.checkIn) > new Date())
  const totalSpent = myBookings.reduce((sum, b) => sum + b.totalCost, 0)
  const totalNights = myBookings.reduce((sum, b) => sum + b.nights, 0)

  return (
    <div className="p-8">
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-white mb-2">Airbnb Bookings</h1>
        <p className="text-slate-400">Find and manage your accommodation bookings worldwide</p>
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
            <CardTitle className="text-sm font-medium text-slate-300">Upcoming Stays</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-white">{upcomingBookings.length}</p>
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
            <CardTitle className="text-sm font-medium text-slate-300">Nights Booked</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-white">{totalNights}</p>
          </CardContent>
        </Card>
      </div>

      {/* Search Accommodation */}
      <Card className="bg-slate-800 border-slate-700 mb-8">
        <CardHeader>
          <CardTitle className="text-white">Search Accommodation</CardTitle>
          <CardDescription className="text-slate-400">Find your perfect stay</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Check-in and Check-out */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-200 mb-2">Check-in Date</label>
              <input
                type="date"
                value={checkInDate}
                onChange={(e) => setCheckInDate(e.target.value)}
                className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-200 mb-2">Check-out Date</label>
              <input
                type="date"
                value={checkOutDate}
                onChange={(e) => setCheckOutDate(e.target.value)}
                className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white"
              />
            </div>
          </div>

          {/* Guests Selection */}
          <div>
            <label className="block text-sm font-medium text-slate-200 mb-3">Number of Guests</label>
            <div className="flex items-center gap-4">
              <button
                onClick={() => setGuests(Math.max(1, guests - 1))}
                className="px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white hover:bg-slate-600"
              >
                -
              </button>
              <input
                type="number"
                min="1"
                max="16"
                value={guests}
                onChange={(e) => setGuests(Math.max(1, Math.min(16, parseInt(e.target.value) || 1)))}
                className="w-16 px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white text-center"
              />
              <button
                onClick={() => setGuests(Math.min(16, guests + 1))}
                className="px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white hover:bg-slate-600"
              >
                +
              </button>
            </div>
          </div>

          <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 text-base">
            Search Stays
          </Button>
        </CardContent>
      </Card>

      {/* Featured Listings */}
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-white mb-4">Featured Stays</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {listings.map((listing) => (
            <Card
              key={listing.id}
              className="bg-slate-800 border-slate-700 overflow-hidden hover:border-slate-500 transition-all cursor-pointer"
            >
              <div className="bg-slate-700/50 p-6 text-4xl flex items-center justify-center">{listing.image}</div>
              <CardContent className="p-4">
                <h3 className="text-white font-bold mb-1">{listing.name}</h3>
                <p className="text-xs text-slate-400 mb-3">{listing.location}</p>

                {/* Rating */}
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-yellow-400">★</span>
                  <span className="text-white text-sm font-semibold">{listing.rating}</span>
                  <span className="text-slate-400 text-xs">({listing.reviews} reviews)</span>
                </div>

                {/* Details */}
                <div className="grid grid-cols-3 gap-2 mb-3 text-xs">
                  <div>
                    <p className="text-slate-400">Bedrooms</p>
                    <p className="text-white font-semibold">{listing.bedrooms}</p>
                  </div>
                  <div>
                    <p className="text-slate-400">Bathrooms</p>
                    <p className="text-white font-semibold">{listing.bathrooms}</p>
                  </div>
                  <div>
                    <p className="text-slate-400">Guests</p>
                    <p className="text-white font-semibold">{listing.guests}</p>
                  </div>
                </div>

                {/* Amenities */}
                <div className="mb-3">
                  <p className="text-xs text-slate-400 mb-2">Amenities</p>
                  <div className="flex flex-wrap gap-1">
                    {listing.amenities.map((amenity, i) => (
                      <span key={i} className="px-2 py-1 bg-slate-700 rounded text-xs text-slate-300">
                        {amenity}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Price and Button */}
                <div className="flex items-center justify-between pt-3 border-t border-slate-700">
                  <div>
                    <p className="text-2xl font-bold text-emerald-400">${listing.price}</p>
                    <p className="text-xs text-slate-400">per night</p>
                  </div>
                  <Button
                    onClick={() => setSelectedListing(listing.id)}
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    View
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* My Bookings */}
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white">My Bookings</CardTitle>
          <CardDescription className="text-slate-400">Your complete booking history</CardDescription>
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
                    <div className="mb-2">
                      <p className="text-white font-bold">{booking.listing}</p>
                      <p className="text-xs text-slate-400">{booking.location}</p>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-xs">
                      <div>
                        <p className="text-slate-400">Check-in</p>
                        <p className="text-slate-200 font-medium">{new Date(booking.checkIn).toLocaleDateString()}</p>
                      </div>
                      <div>
                        <p className="text-slate-400">Check-out</p>
                        <p className="text-slate-200 font-medium">{new Date(booking.checkOut).toLocaleDateString()}</p>
                      </div>
                      <div>
                        <p className="text-slate-400">Nights</p>
                        <p className="text-slate-200 font-medium">{booking.nights}</p>
                      </div>
                      <div>
                        <p className="text-slate-400">Guests</p>
                        <p className="text-slate-200 font-medium">{booking.guests}</p>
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
