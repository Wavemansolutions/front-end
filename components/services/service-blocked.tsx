'use client'

import ServiceBackButton from '@/components/dashboard/service-back-button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { ManagedServiceStatus } from '@/lib/services/catalog'

export default function ServiceBlocked({
  title,
  status,
  reason,
}: {
  title: string
  status: ManagedServiceStatus
  reason?: string
}) {
  const isMaintenance = status === 'maintenance'

  return (
    <div className="space-y-6 p-4 sm:p-6 md:p-8">
      <ServiceBackButton href="/dashboard" label="Back to dashboard" />
      <Card className="border-slate-700 bg-slate-900 text-white">
        <CardHeader>
          <div className="mb-3 inline-flex w-fit rounded-full border border-yellow-500/30 bg-yellow-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-yellow-300">
            {isMaintenance ? 'Maintenance Mode' : 'Service Disabled'}
          </div>
          <CardTitle>{title}</CardTitle>
          <CardDescription className="text-slate-300">
            {isMaintenance
              ? `${title} is temporarily under maintenance.`
              : `${title} is currently disabled by the admin.`}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-slate-300">
          <p>
            {reason?.trim()
              ? reason
              : isMaintenance
                ? 'This service has been paused for maintenance. Please check again later.'
                : 'This service has been turned off temporarily. Please contact support if you need an update.'}
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
