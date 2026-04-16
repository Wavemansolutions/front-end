'use client'

interface ServiceBlockedProps {
  serviceName: string
  status: 'active' | 'maintenance' | 'disabled'
  reason?: string | null
}

export default function ServiceBlocked({
  serviceName,
  status,
  reason,
}: ServiceBlockedProps) {
  const isMaintenance = status === 'maintenance'

  return (
    <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 text-xl">⚠️</div>

        <div className="flex-1">
          <h3 className="text-base font-semibold text-red-700">
            {serviceName} is currently {isMaintenance ? 'under maintenance' : 'disabled'}
          </h3>

          <p className="mt-1 text-sm text-red-600">
            This service is currently unavailable. Please contact support for assistance.
          </p>

          {reason ? (
            <p className="mt-2 text-sm text-red-700">
              <span className="font-medium">Reason:</span> {reason}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  )
}