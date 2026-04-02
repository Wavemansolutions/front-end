'use client'

import { useState } from 'react'
import ServiceBackButton from '@/components/dashboard/service-back-button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

interface EventTicket {
  id: string
  event: string
  location: string
  date: string
  type: string
  price: number
  status: 'available' | 'sold_out'
}

export default function EventTicketsPage() {
  const [tickets] = useState<EventTicket[]>([
    {
      id: '1',
      event: 'Afrobeats Live Festival',
      location: 'Lagos, Nigeria',
      date: '2026-05-12',
      type: 'VIP',
      price: 50000,
      status: 'available',
    },
    {
      id: '2',
      event: 'Tech Innovation Summit',
      location: 'Abuja, Nigeria',
      date: '2026-06-02',
      type: 'Regular',
      price: 15000,
      status: 'available',
    },
    {
      id: '3',
      event: 'Comedy Night Special',
      location: 'Port Harcourt, Nigeria',
      date: '2026-06-18',
      type: 'Premium',
      price: 25000,
      status: 'sold_out',
    },
  ])

  const [selectedEvent, setSelectedEvent] = useState('')
  const [quantity, setQuantity] = useState('1')

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6">
      <ServiceBackButton />

      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-white">Event Tickets</h1>
        <p className="text-slate-400 mt-1">Book concerts, shows, and special events.</p>
      </div>

      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white">Book Ticket</CardTitle>
          <CardDescription className="text-slate-400">
            Select an event and reserve your seat.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="block text-sm text-slate-300 mb-2">Select Event</label>
            <select
              value={selectedEvent}
              onChange={(e) => setSelectedEvent(e.target.value)}
              className="w-full rounded-md border border-slate-600 bg-slate-700 px-3 py-2 text-white"
            >
              <option value="">Choose event</option>
              {tickets
                .filter((ticket) => ticket.status === 'available')
                .map((ticket) => (
                  <option key={ticket.id} value={ticket.id}>
                    {ticket.event} - ₦{ticket.price.toLocaleString()}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="block text-sm text-slate-300 mb-2">Quantity</label>
            <Input
              type="number"
              min="1"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="bg-slate-700 border-slate-600 text-white"
            />
          </div>

          <Button className="w-full bg-blue-600 hover:bg-blue-700">
            Continue Booking
          </Button>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {tickets.map((ticket) => (
          <Card key={ticket.id} className="bg-slate-800 border-slate-700">
            <CardHeader>
              <CardTitle className="text-white text-lg">{ticket.event}</CardTitle>
              <CardDescription className="text-slate-400">{ticket.location}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p className="text-slate-300">
                <span className="text-slate-400">Date:</span> {ticket.date}
              </p>
              <p className="text-slate-300">
                <span className="text-slate-400">Type:</span> {ticket.type}
              </p>
              <p className="text-slate-300">
                <span className="text-slate-400">Price:</span> ₦{ticket.price.toLocaleString()}
              </p>
              <p className={ticket.status === 'available' ? 'text-emerald-400' : 'text-red-400'}>
                {ticket.status === 'available' ? 'Available' : 'Sold Out'}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}