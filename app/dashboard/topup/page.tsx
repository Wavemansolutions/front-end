'use client'

import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

const services = [
  {
    title: 'Airtime',
    description: 'Buy airtime directly from its own page.',
    href: '/dashboard/airtime',
    icon: '📲',
  },
  {
    title: 'Data',
    description: 'Buy data bundles from the standalone data page.',
    href: '/dashboard/data',
    icon: '📶',
  },
  {
    title: 'Cable',
    description: 'Subscribe to cable TV from the dedicated cable page.',
    href: '/dashboard/cable',
    icon: '📺',
  },
  {
    title: 'Electricity',
    description: 'Pay electricity bills from the dedicated electricity page.',
    href: '/dashboard/electricity',
    icon: '💡',
  },
]

export default function TopupPage() {
  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6">
      <Card className="bg-slate-900 border-slate-800 text-white">
        <CardHeader>
          <CardTitle>Topup Hub</CardTitle>
          <CardDescription className="text-slate-400">
            Airtime, data, cable, and electricity now have separate standalone pages.
          </CardDescription>
        </CardHeader>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {services.map((service) => (
          <Link key={service.href} href={service.href}>
            <Card className="h-full bg-slate-900 border-slate-800 text-white transition-all hover:bg-slate-800 hover:border-slate-700">
              <CardHeader>
                <div className="text-4xl mb-2">{service.icon}</div>
                <CardTitle>{service.title}</CardTitle>
                <CardDescription className="text-slate-400">{service.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <span className="text-sm text-blue-400">Open {service.title}</span>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  )
}
