export type ManagedServiceStatus = 'active' | 'maintenance' | 'disabled'

export type ManagedService = {
  service_name: string
  label: string
  description: string
  category: 'Telecom' | 'Utilities' | 'Education' | 'Travel' | 'Communication' | 'Core'
  dashboardHref?: string
  backendKey?: string
}

export const MANAGED_SERVICES: ManagedService[] = [
  { service_name: 'airtime', label: 'Airtime', description: 'Airtime purchase service', category: 'Telecom', dashboardHref: '/dashboard/airtime', backendKey: 'airtime' },
  { service_name: 'data', label: 'Data', description: 'Data bundle purchase service', category: 'Telecom', dashboardHref: '/dashboard/data', backendKey: 'data' },
  { service_name: 'cable', label: 'Cable', description: 'Cable TV subscription service', category: 'Utilities', dashboardHref: '/dashboard/cable', backendKey: 'cable' },
  { service_name: 'showmax', label: 'Showmax', description: 'Showmax subscription service', category: 'Utilities', dashboardHref: '/dashboard/showmax', backendKey: 'showmax' },
  { service_name: 'electricity', label: 'Electricity', description: 'Electricity bill payment service', category: 'Utilities', dashboardHref: '/dashboard/electricity', backendKey: 'electricity' },
  { service_name: 'giftcard', label: 'Giftcard', description: 'Gift card purchase service', category: 'Telecom', dashboardHref: '/dashboard/giftcard', backendKey: 'giftcard' },
  { service_name: 'waec', label: 'WAEC Result', description: 'WAEC result checker service', category: 'Education', dashboardHref: '/dashboard/waec', backendKey: 'waec' },
  { service_name: 'jamb', label: 'JAMB PIN', description: 'JAMB PIN purchase service', category: 'Education', dashboardHref: '/dashboard/jamb', backendKey: 'jamb' },
  { service_name: 'voip', label: 'VoIP', description: 'VoIP service', category: 'Communication', dashboardHref: '/dashboard/voip' },
  { service_name: 'esim', label: 'eSIM', description: 'eSIM service', category: 'Communication', dashboardHref: '/dashboard/esim' },
  { service_name: 'flights', label: 'Flights', description: 'Flight booking service', category: 'Travel', dashboardHref: '/dashboard/flights' },
  { service_name: 'airbnb', label: 'Airbnb', description: 'Airbnb booking service', category: 'Travel', dashboardHref: '/dashboard/airbnb' },
  { service_name: 'event_tickets', label: 'Event Tickets', description: 'Event ticket service', category: 'Travel', dashboardHref: '/dashboard/event-tickets' },
  { service_name: 'sms', label: 'SMS', description: 'SMS service integration', category: 'Communication' },
  { service_name: 'extensions', label: 'Extensions', description: 'Phone extension service', category: 'Communication' },
  { service_name: 'wallet_funding', label: 'Wallet Funding', description: 'Wallet funding via payment channels', category: 'Core' },
  { service_name: 'monnify', label: 'Monnify', description: 'Virtual account and Monnify integration', category: 'Core' },
  { service_name: 'paystack', label: 'Paystack', description: 'Paystack payment integration', category: 'Core' },
]

export const MANAGED_SERVICE_NAMES = MANAGED_SERVICES.map((service) => service.service_name)

export function getManagedServiceMeta(serviceName: string) {
  return MANAGED_SERVICES.find((service) => service.service_name === serviceName)
}
