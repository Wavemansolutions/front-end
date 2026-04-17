'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

const FUNDING_SERVICE_CHARGE = 20

interface DashboardData {
  walletBalance: number
}

type AdvertSlide = {
  id: number
  badge: string
  title: string
  description: string
  href: string
  cta: string
  gradient: string
  imageUrl?: string
}

const defaultAdvertSlides: AdvertSlide[] = [
  {
    id: 1,
    badge: 'Hot Offer',
    title: 'Buy Airtime & Get Fast Delivery',
    description:
      'Recharge all major networks in seconds with secure wallet payment and instant processing.',
    href: '/dashboard/airtime',
    cta: 'Buy Airtime',
    gradient: 'from-blue-700 via-cyan-600 to-sky-500',
    imageUrl: '',
  },
  {
    id: 2,
    badge: 'Popular Data',
    title: 'Affordable Data Bundles for Every Network',
    description:
      'Browse MTN, Airtel, Glo, and 9mobile plans with smooth checkout and quick activation.',
    href: '/dashboard/data',
    cta: 'Buy Data',
    gradient: 'from-emerald-700 via-green-600 to-lime-500',
    imageUrl: '',
  },
  {
    id: 3,
    badge: 'TV & Utility',
    title: 'Pay Cable and Electricity with Ease',
    description: 'Renew subscriptions and settle bills from one dashboard without stress.',
    href: '/dashboard/cable',
    cta: 'Pay Bills',
    gradient: 'from-violet-700 via-fuchsia-600 to-pink-500',
    imageUrl: '',
  },
  {
    id: 4,
    badge: 'Giftcards',
    title: 'Trade Giftcards at Great Rates',
    description:
      'Select your country and card type, then enjoy a clean and simple giftcard experience.',
    href: '/dashboard/giftcard',
    cta: 'Open Giftcards',
    gradient: 'from-orange-600 via-amber-500 to-yellow-400',
    imageUrl: '',
  },
]

export default function DashboardPage() {
  const supabase = createClient()

  const [data, setData] = useState<DashboardData>({
    walletBalance: 0,
  })
  const [isLoading, setIsLoading] = useState(true)
  const [showAddFundsForm, setShowAddFundsForm] = useState(false)
  const [amount, setAmount] = useState('')
  const [isLoadingPayment, setIsLoadingPayment] = useState(false)
  const [paymentError, setPaymentError] = useState<string | null>(null)
  const [serviceStatusMap, setServiceStatusMap] = useState<Record<string, { status?: string }>>({})
  const [advertSlides, setAdvertSlides] = useState<AdvertSlide[]>(defaultAdvertSlides)
  const [activeAdvert, setActiveAdvert] = useState(0)

  useEffect(() => {
    void fetchDashboardData()
    void fetchAdverts()
    void fetchServiceStatuses()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (advertSlides.length <= 1) return

    const timer = window.setInterval(() => {
      setActiveAdvert((previous) => (previous + 1) % advertSlides.length)
    }, 4000)

    return () => window.clearInterval(timer)
  }, [advertSlides])

  const fetchAdverts = async () => {
    try {
      const response = await fetch('/api/admin/dashboard-adverts', {
        cache: 'no-store',
      })

      const payload = await response.json()

      if (response.ok && Array.isArray(payload?.slides) && payload.slides.length > 0) {
        setAdvertSlides(payload.slides)
      } else {
        setAdvertSlides(defaultAdvertSlides)
      }
    } catch (error) {
      console.error('[dashboard] adverts fetch error:', error)
      setAdvertSlides(defaultAdvertSlides)
    }
  }

  const fetchServiceStatuses = async () => {
    try {
      const { data, error } = await supabase
        .from('service_status')
        .select('service_name,status')

      if (error) throw error

      const map: Record<string, { status?: string }> = {}
      ;(data || []).forEach((item: any) => {
        map[String(item.service_name)] = {
          status: item.status,
        }
      })

      setServiceStatusMap(map)
    } catch (error) {
      console.error('[dashboard] service status fetch error:', error)
      setServiceStatusMap({})
    }
  }

  const fetchDashboardData = async () => {
    setIsLoading(true)

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (!session?.user) {
        setData({ walletBalance: 0 })
        return
      }

      const userId = session.user.id
      const accessToken = session.access_token

      let walletBalance = 0

      const { data: walletData, error: walletError } = await supabase
        .from('wallets')
        .select('balance')
        .eq('user_id', userId)
        .maybeSingle()

      if (!walletError && walletData) {
        walletBalance = Number(walletData.balance || 0)
      } else if (accessToken && process.env.NEXT_PUBLIC_BACKEND_URL) {
        const balanceResponse = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/wallet/balance`, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
          cache: 'no-store',
        })

        if (balanceResponse.ok) {
          const balancePayload = await balanceResponse.json()
          walletBalance = Number(balancePayload?.balance || 0)
        }
      }

      setData({ walletBalance })
    } catch (error) {
      console.error('[dashboard] fetch error:', error)
      setData({ walletBalance: 0 })
    } finally {
      setIsLoading(false)
    }
  }

  const enteredAmount = useMemo(() => {
    const parsed = Number(amount)
    return Number.isFinite(parsed) ? parsed : 0
  }, [amount])

  const netWalletCredit = useMemo(() => Math.max(enteredAmount - FUNDING_SERVICE_CHARGE, 0), [enteredAmount])

  const handleInitializePayment = async (event?: React.FormEvent) => {
    event?.preventDefault()

    const paymentAmount = Number(amount)
    if (!Number.isFinite(paymentAmount) || paymentAmount <= FUNDING_SERVICE_CHARGE) {
      setPaymentError(`Minimum funding amount must be greater than ₦${FUNDING_SERVICE_CHARGE}`)
      return
    }

    setIsLoadingPayment(true)
    setPaymentError(null)

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (!session?.user) {
        throw new Error('Please log in again before funding your wallet.')
      }

      const response = await fetch('/api/paystack/initialize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: session.user.id,
          customerEmail: session.user.email,
          amount: paymentAmount,
          customerName: session.user.email?.split('@')[0] || 'User',
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result?.error || 'Failed to initialize payment')
      }

      const paystackUrl = result?.data?.authorization_url
      if (!paystackUrl) {
        throw new Error('Payment link not returned by Paystack')
      }

      window.location.assign(paystackUrl)
    } catch (error: any) {
      console.error('[dashboard] initialize payment error:', error)
      setPaymentError(error?.message || 'Failed to initialize payment')
    } finally {
      setIsLoadingPayment(false)
    }
  }

  const serviceLinks = [
    { icon: '📲', label: 'Airtime', href: '/dashboard/airtime', serviceName: 'airtime' },
    { icon: '📶', label: 'Data', href: '/dashboard/data', serviceName: 'data' },
    { icon: '📺', label: 'Cable', href: '/dashboard/cable', serviceName: 'cable' },
    { icon: '🎬', label: 'Showmax', href: '/dashboard/showmax', serviceName: 'showmax' },
    { icon: '💡', label: 'Electricity', href: '/dashboard/electricity', serviceName: 'electricity' },
    { icon: '🎁', label: 'Giftcard', href: '/dashboard/giftcard', serviceName: 'giftcard' },
    { icon: '📞', label: 'VoIP', href: '/dashboard/voip' },
    { icon: '🎫', label: 'eSIM', href: '/dashboard/esim', serviceName: 'esim' },
    { icon: '📝', label: 'WAEC Result', href: '/dashboard/waec', serviceName: 'waec' },
    { icon: '🎟️', label: 'JAMB PIN', href: '/dashboard/jamb', serviceName: 'jamb' },
    { icon: '✈️', label: 'Flights', href: '/dashboard/flights', serviceName: 'flights' },
    { icon: '🏠', label: 'Airbnb', href: '/dashboard/airbnb', serviceName: 'airbnb' },
    { icon: '🎟️', label: 'Event Tickets', href: '/dashboard/event-tickets', serviceName: 'event_tickets' },
  ]

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center p-6">
        <div className="text-center">
          <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-slate-700 border-t-blue-500" />
          <p className="text-slate-400">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 p-4 sm:p-6 md:p-8">
      <div>
        <h1 className="mb-2 text-2xl font-bold text-white sm:text-3xl md:text-4xl">Dashboard</h1>
        <p className="text-sm text-slate-400 sm:text-base">
          Manage your wallet and access all telecom services quickly.
        </p>
      </div>

      <div className="max-w-xl space-y-4">
        <Card className="border-slate-700 bg-slate-800">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm text-slate-300">Wallet Balance</CardTitle>
              <span className="text-2xl">💰</span>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-white md:text-3xl">
              ₦{Number(data.walletBalance || 0).toFixed(2)}
            </p>
            <p className="mt-1 text-xs text-slate-400">Available credit</p>
            <Button
              size="sm"
              onClick={() => setShowAddFundsForm((previous) => !previous)}
              className="mt-3 w-full bg-blue-600 hover:bg-blue-700"
            >
              {showAddFundsForm ? 'Close Add Funds' : 'Add Funds'}
            </Button>
          </CardContent>
        </Card>

        {showAddFundsForm && (
          <Card className="border-emerald-700/50 bg-gradient-to-br from-emerald-900/40 to-teal-900/40">
            <CardHeader>
              <CardTitle className="text-white">Add Funds</CardTitle>
              <CardDescription className="text-slate-300">Fund your wallet instantly from here.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="mb-4 rounded-xl border border-yellow-500/30 bg-yellow-500/10 p-3">
                <p className="text-sm font-semibold text-yellow-300">Funding Notice</p>
                <p className="mt-1 text-sm text-yellow-200/90">
                  A flat <span className="font-semibold">₦20 service charge</span> applies to every
                  wallet funding.
                </p>
                <p className="mt-1 text-xs text-yellow-100/80">
                  Example: if you send <span className="font-semibold">₦100</span>, your wallet will
                  receive <span className="font-semibold">₦80</span>.
                </p>
              </div>

              <form onSubmit={handleInitializePayment} className="space-y-4">
                <div>
                  <label className="mb-2 block text-sm text-slate-300">Amount (₦)</label>
                  <Input
                    type="number"
                    min="21"
                    step="1"
                    placeholder="Enter amount"
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                    className="border-slate-600 bg-slate-700 text-white"
                  />
                </div>

                {enteredAmount > 0 && (
                  <div className="rounded-xl border border-slate-600 bg-slate-800/70 p-3 text-sm">
                    <div className="flex items-center justify-between text-slate-300">
                      <span>Amount Paid</span>
                      <span>₦{enteredAmount.toFixed(2)}</span>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-red-300">
                      <span>Service Charge</span>
                      <span>₦{FUNDING_SERVICE_CHARGE.toFixed(2)}</span>
                    </div>
                    <div className="mt-2 flex items-center justify-between border-t border-slate-600 pt-2 font-semibold text-emerald-300">
                      <span>Wallet Credit</span>
                      <span>₦{netWalletCredit.toFixed(2)}</span>
                    </div>
                  </div>
                )}

                {paymentError && (
                  <div className="rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                    {paymentError}
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={isLoadingPayment}
                  className="w-full bg-emerald-600 hover:bg-emerald-700"
                >
                  {isLoadingPayment ? 'Redirecting...' : 'Continue to Payment'}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}
      </div>

      <div>
        <h2 className="mb-4 text-lg font-semibold text-white sm:text-xl">Services</h2>
        <div className="grid grid-cols-3 gap-3 sm:gap-4">
          {serviceLinks.map((service) => {
            const statusRow = service.serviceName ? serviceStatusMap[service.serviceName] : undefined
            const isBlocked = statusRow?.status === 'maintenance' || statusRow?.status === 'disabled'

            return (
              <Link
                key={service.href}
                href={isBlocked ? '#' : service.href}
                className={`relative flex min-h-[110px] flex-col items-center justify-center gap-2 rounded-2xl border p-3 text-center transition-all sm:min-h-[132px] sm:p-4 ${
                  isBlocked
                    ? 'cursor-not-allowed border-slate-800 bg-slate-900 opacity-70'
                    : 'border-slate-700 bg-slate-800 hover:bg-slate-700'
                }`}
                onClick={(event) => {
                  if (isBlocked) event.preventDefault()
                }}
              >
                <div className="text-2xl sm:text-3xl">{service.icon}</div>
                <div className="text-xs font-semibold leading-tight text-slate-100 sm:text-sm">
                  {service.label}
                </div>
                {isBlocked ? (
                  <div className="rounded-full border border-yellow-500/30 bg-yellow-500/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-yellow-300">
                    {statusRow?.status}
                  </div>
                ) : null}
              </Link>
            )
          })}
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-white sm:text-xl">Featured Offers</h2>
            <p className="text-sm text-slate-400">
              Swipe through adverts for our top services.
            </p>
          </div>

          <div className="hidden items-center gap-2 sm:flex">
            {advertSlides.map((slide, index) => (
              <button
                key={slide.id}
                type="button"
                onClick={() => setActiveAdvert(index)}
                className={`h-2.5 rounded-full transition-all ${
                  activeAdvert === index ? 'w-8 bg-white' : 'w-2.5 bg-slate-600'
                }`}
                aria-label={`Show advert ${index + 1}`}
              />
            ))}
          </div>
        </div>

        <div className="relative overflow-hidden rounded-3xl border border-slate-700 bg-slate-900">
          <div
            className="flex transition-transform duration-700 ease-out"
            style={{ transform: `translateX(-${activeAdvert * 100}%)` }}
          >
            {advertSlides.map((slide) => (
              <div key={slide.id} className="min-w-full">
                <div
                  className={`relative min-h-[220px] overflow-hidden bg-gradient-to-r ${slide.gradient} p-5 sm:min-h-[260px] sm:p-8`}
                >
                  {slide.imageUrl ? (
                    <div
                      className="absolute inset-0 bg-cover bg-center opacity-25"
                      style={{ backgroundImage: `url(${slide.imageUrl})` }}
                    />
                  ) : null}

                  <div className="absolute inset-0 bg-black/20" />
                  <div className="absolute right-4 top-4 text-5xl opacity-15 sm:right-8 sm:top-6 sm:text-7xl">
                    ✦
                  </div>

                  <div className="relative z-10 flex h-full flex-col justify-between gap-6">
                    <div className="max-w-2xl">
                      <span className="inline-flex rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-white">
                        {slide.badge}
                      </span>
                      <h3 className="mt-4 max-w-xl text-2xl font-bold text-white sm:text-4xl">
                        {slide.title}
                      </h3>
                      <p className="mt-3 max-w-xl text-sm leading-6 text-white/90 sm:text-base">
                        {slide.description}
                      </p>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <Link
                        href={slide.href || '/dashboard'}
                        className="inline-flex w-full items-center justify-center rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-slate-900 transition hover:scale-[1.02] sm:w-auto"
                      >
                        {slide.cta || 'Open'}
                      </Link>

                      <div className="flex items-center gap-2 self-start sm:self-auto">
                        {advertSlides.map((item, index) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setActiveAdvert(index)}
                            className={`h-2.5 rounded-full transition-all ${
                              activeAdvert === index ? 'w-8 bg-white' : 'w-2.5 bg-white/40'
                            }`}
                            aria-label={`Advert ${index + 1}`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}