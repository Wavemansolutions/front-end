'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import ServiceBackButton from '@/components/dashboard/service-back-button'
import TransactionSuccessFlash from '@/components/transaction-success-flash'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { createClient } from '@/lib/supabase/client'
import { useServiceStatus } from '@/lib/services/status'
import ServiceBlocked from '@/components/services/service-blocked'

type CablePlan = {
  code: string
  name: string
  amount: number
}

type CableProvider = {
  id: string
  name: string
  serviceID: string
  plans: CablePlan[]
}

type ProvidersResponse = {
  success: boolean
  providers: CableProvider[]
  debug?: any
}

type VerificationResult = {
  success: true
  provider: {
    id: string
    name: string
    serviceID: string
  }
  customerName: string
  smartcardNumber: string
  currentBouquet?: string | null
  dueDate?: string | null
}

const STATIC_PROVIDERS: CableProvider[] = [
  { id: 'dstv', name: 'DStv', serviceID: 'dstv', plans: [] },
  { id: 'gotv', name: 'GOtv', serviceID: 'gotv', plans: [] },
  { id: 'startimes', name: 'Startimes', serviceID: 'startimes', plans: [] },
]

const PROVIDER_LOGOS: Record<string, string> = {
  dstv: 'https://upload.wikimedia.org/wikipedia/commons/2/23/DStv_Logo_2012.png',
  gotv: 'https://www.infoeast.ng/wp-content/uploads/2026/03/GOTV-Packages-Prices-Channels-1200x900.png',
  startimes: 'https://images.seeklogo.com/logo-png/35/1/startimes-logo-png_seeklogo-354934.png',
}

function normalizeSmartcard(value: string) {
  return String(value || '').replace(/\D/g, '').slice(0, 20)
}

function normalizePhone(value: string) {
  return String(value || '').replace(/\D/g, '').slice(0, 15)
}

function isDetectableSmartcard(value: string) {
  return normalizeSmartcard(value).length >= 8
}

function getProviderLogo(provider: CableProvider | null) {
  if (!provider) return ''

  const key = String(provider.serviceID || provider.id || '')
    .trim()
    .toLowerCase()

  if (key.includes('dstv')) return PROVIDER_LOGOS.dstv
  if (key.includes('gotv')) return PROVIDER_LOGOS.gotv
  if (key.includes('start')) return PROVIDER_LOGOS.startimes

  return PROVIDER_LOGOS[provider.id] || ''
}

export default function CablePage() {
  const serviceState = useServiceStatus('cable')
  const supabase = createClient()
  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || ''

  const [smartcardNumber, setSmartcardNumber] = useState('')
  const [phone, setPhone] = useState('')
  const [providers, setProviders] = useState<CableProvider[]>(STATIC_PROVIDERS)
  const [selectedProviderId, setSelectedProviderId] = useState('')
  const [selectedPlanCode, setSelectedPlanCode] = useState('')
  const [verifiedCustomerName, setVerifiedCustomerName] = useState('')
  const [verifiedBouquet, setVerifiedBouquet] = useState('')
  const [verifiedDueDate, setVerifiedDueDate] = useState('')
  const [message, setMessage] = useState('')
  const [debugMessage, setDebugMessage] = useState('')

  const [isLoadingProviders, setIsLoadingProviders] = useState(false)
  const [isVerifying, setIsVerifying] = useState(false)
  const [isBuying, setIsBuying] = useState(false)

  const [successOpen, setSuccessOpen] = useState(false)
  const [successTitle, setSuccessTitle] = useState('Transaction Successful')
  const [successMessage, setSuccessMessage] = useState('Your cable subscription was completed successfully.')

  const didLoadProviders = useRef(false)
  const verifyTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const lastVerifiedKeyRef = useRef('')
  const activeVerifyRequestRef = useRef(0)

  const normalizedSmartcard = useMemo(() => normalizeSmartcard(smartcardNumber), [smartcardNumber])
  const normalizedPhone = useMemo(() => normalizePhone(phone), [phone])

  const selectedProvider = useMemo(() => {
    return providers.find((item) => item.id === selectedProviderId) || null
  }, [providers, selectedProviderId])

  const selectedPlan = useMemo(() => {
    return selectedProvider?.plans.find((item) => item.code === selectedPlanCode) || null
  }, [selectedProvider, selectedPlanCode])

  const providerLogo = selectedProvider ? getProviderLogo(selectedProvider) : ''

  const openSuccess = (title: string, msg: string) => {
    setSuccessTitle(title)
    setSuccessMessage(msg)
    setSuccessOpen(true)
  }

  const getFreshAccessToken = async () => {
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession()

    if (error || !session?.access_token) {
      throw new Error('Your session has expired. Please log in again.')
    }

    localStorage.setItem('telecom_token', session.access_token)
    return session.access_token
  }

  const resetVerificationState = () => {
    setVerifiedCustomerName('')
    setVerifiedBouquet('')
    setVerifiedDueDate('')
    lastVerifiedKeyRef.current = ''
  }

  const loadProviders = async () => {
    try {
      setIsLoadingProviders(true)
      setMessage('')
      setDebugMessage('')

      const res = await fetch(`${backendUrl}/api/cable/providers`)
      const data: ProvidersResponse | { error?: string } = await res.json()

      if (!res.ok || !('success' in data)) {
        throw new Error((data as any)?.error || 'Failed to load cable providers')
      }

      const liveProviders = Array.isArray(data.providers) ? data.providers : []

      const mergedProviders = STATIC_PROVIDERS.map((staticProvider) => {
        const liveProvider = liveProviders.find((item) => item.id === staticProvider.id)
        return liveProvider
          ? {
              ...staticProvider,
              ...liveProvider,
              plans: Array.isArray(liveProvider.plans) ? liveProvider.plans : [],
            }
          : staticProvider
      })

      setProviders(mergedProviders)

      const summary = mergedProviders
        .map((provider) => `${provider.name}: ${provider.plans.length}`)
        .join(' | ')

      setDebugMessage(`Loaded packages → ${summary}`)
    } catch (error: any) {
      setProviders(STATIC_PROVIDERS)
      setMessage(error.message || 'Failed to load cable providers')
    } finally {
      setIsLoadingProviders(false)
    }
  }

  const verifyIucForSelectedOperator = async (iuc: string, serviceID: string) => {
    if (!isDetectableSmartcard(iuc)) {
      resetVerificationState()
      setMessage('Enter a valid IUC / smartcard number.')
      return
    }

    if (!serviceID) {
      resetVerificationState()
      setMessage('Select cable operator first.')
      return
    }

    const verifyKey = `${serviceID}:${iuc}`

    if (verifyKey === lastVerifiedKeyRef.current) {
      return
    }

    const requestId = Date.now()
    activeVerifyRequestRef.current = requestId
    setIsVerifying(true)

    try {
      const token = await getFreshAccessToken()
      const res = await fetch(`${backendUrl}/api/cable/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ smartcardNumber: iuc, serviceID }),
      })

      const data: VerificationResult | { error?: string } = await res.json()

      if (activeVerifyRequestRef.current !== requestId) {
        return
      }

      if (!res.ok || !('success' in data)) {
        throw new Error((data as any)?.error || 'IUC verification failed')
      }

      setVerifiedCustomerName(data.customerName || '')
      setVerifiedBouquet(data.currentBouquet || '')
      setVerifiedDueDate(data.dueDate || '')
      setMessage(`Verified successfully: ${data.customerName}`)
      lastVerifiedKeyRef.current = verifyKey
    } catch (error: any) {
      resetVerificationState()
      setMessage(error.message || 'Could not verify this IUC / smartcard number')
    } finally {
      if (activeVerifyRequestRef.current === requestId) {
        setIsVerifying(false)
      }
    }
  }

  useEffect(() => {
    if (didLoadProviders.current) return
    didLoadProviders.current = true
    void loadProviders()
  }, [])

  useEffect(() => {
    setSelectedPlanCode('')
    resetVerificationState()
    setMessage('')
  }, [selectedProviderId])

  useEffect(() => {
    const serviceID = selectedProvider?.serviceID || ''

    if (!normalizedSmartcard || !serviceID) {
      if (verifyTimeoutRef.current) clearTimeout(verifyTimeoutRef.current)
      resetVerificationState()
      return
    }

    if (!isDetectableSmartcard(normalizedSmartcard)) {
      if (verifyTimeoutRef.current) clearTimeout(verifyTimeoutRef.current)
      resetVerificationState()
      return
    }

    if (verifyTimeoutRef.current) {
      clearTimeout(verifyTimeoutRef.current)
    }

    verifyTimeoutRef.current = setTimeout(() => {
      void verifyIucForSelectedOperator(normalizedSmartcard, serviceID)
    }, 700)

    return () => {
      if (verifyTimeoutRef.current) {
        clearTimeout(verifyTimeoutRef.current)
      }
    }
  }, [normalizedSmartcard, selectedProvider?.serviceID])

  const handlePurchase = async () => {
    try {
      if (!backendUrl) {
        setMessage('Backend URL is missing. Set NEXT_PUBLIC_BACKEND_URL.')
        return
      }

      if (!selectedProvider) {
        setMessage('Select a cable operator.')
        return
      }

      if (!verifiedCustomerName) {
        setMessage('Verify the IUC / smartcard number first.')
        return
      }

      if (!selectedPlan) {
        setMessage('Choose a bouquet / plan.')
        return
      }

      if (!normalizedPhone) {
        setMessage('Enter your phone number.')
        return
      }

      setIsBuying(true)
      setMessage('')

      const token = await getFreshAccessToken()

      const res = await fetch(`${backendUrl}/api/cable/purchase`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          smartcardNumber: normalizedSmartcard,
          serviceID: selectedProvider.serviceID,
          variationCode: selectedPlan.code,
          amount: selectedPlan.amount,
          phone: normalizedPhone,
          customerName: verifiedCustomerName,
        }),
      })

      const data = await res.json()

      if (res.status === 401) {
        throw new Error('Your session has expired. Please log in again.')
      }

      if (!res.ok || data.success !== true) {
        throw new Error(data.error || 'Cable purchase failed')
      }

      setMessage(
        data.pending
          ? `Purchase submitted. ₦${Number(data.bonusAmount || 1).toFixed(
              2
            )} bonus added. New balance: ₦${Number(data.balance || 0).toLocaleString()}.`
          : `Cable purchase successful. ₦${Number(data.bonusAmount || 1).toFixed(
              2
            )} bonus added. New balance: ₦${Number(data.balance || 0).toLocaleString()}.`
      )

      openSuccess(
        data.pending ? 'Cable Purchase Submitted' : 'Cable Purchase Successful',
        data.pending
          ? `Your subscription request for ${data.customerName || verifiedCustomerName} is awaiting provider confirmation.`
          : `Subscription successful for ${data.customerName || verifiedCustomerName}.`
      )
    } catch (error: any) {
      setMessage(error.message || 'Cable purchase failed')
    } finally {
      setIsBuying(false)
    }
  }

  const canBuy =
    normalizedSmartcard.length >= 8 &&
    verifiedCustomerName !== '' &&
    selectedProvider !== null &&
    selectedPlan !== null &&
    normalizedPhone !== '' &&
    !isBuying

  if (serviceState.loading) {
    return <div className="p-6 text-sm text-slate-400">Loading service...</div>
  }

  if (serviceState.isBlocked) {
    return <ServiceBlocked title="Cable" status={serviceState.status} reason={serviceState.reason} />
  }

  return (
    <div className="space-y-6 p-4 sm:p-6 md:p-8">
      <TransactionSuccessFlash
        open={successOpen}
        onClose={() => setSuccessOpen(false)}
        title={successTitle}
        message={successMessage}
      />

      <ServiceBackButton />

      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">Cable</h1>
        <p className="mt-1 text-slate-400">
          Select your cable operator manually, verify the customer name on the IUC, then complete payment.
        </p>
      </div>

      <Card className="border-slate-800 bg-slate-900 text-white">
        <CardHeader>
          <CardTitle>Subscribe Cable</CardTitle>
          <CardDescription className="text-slate-400">
            Operator selection is manual. IUC verification happens after you choose the operator.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300">
            Buy cable and get <span className="font-semibold">₦1 bonus</span> added to your wallet after every successful purchase.
          </div>

          {debugMessage ? (
            <div className="rounded-md border border-sky-500/20 bg-sky-500/10 p-3 text-xs text-sky-300">
              {debugMessage}
            </div>
          ) : null}

          <div>
            <label className="mb-3 block text-sm text-slate-300">Cable Operator</label>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {providers.map((provider) => {
                const active = provider.id === selectedProviderId
                const logo = getProviderLogo(provider)

                return (
                  <button
                    key={provider.id}
                    type="button"
                    onClick={() => setSelectedProviderId(provider.id)}
                    className={`rounded-2xl border p-4 text-left transition ${
                      active
                        ? 'border-emerald-500 bg-emerald-500/10'
                        : 'border-slate-700 bg-slate-800 hover:border-slate-500'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-full bg-white p-2">
                        {logo ? (
                          <Image
                            src={logo}
                            alt={provider.name}
                            width={48}
                            height={48}
                            className="h-12 w-12 object-contain"
                            unoptimized
                          />
                        ) : (
                          <span className="text-xl">📺</span>
                        )}
                      </div>

                      <div>
                        <p className="font-semibold text-white">{provider.name}</p>
                        <p className="text-xs text-slate-400">
                          {provider.plans.length > 0
                            ? `${provider.plans.length} package${provider.plans.length > 1 ? 's' : ''}`
                            : isLoadingProviders
                              ? 'Loading packages...'
                              : 'No packages loaded yet'}
                        </p>
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm text-slate-300">IUC / Smartcard Number</label>
            <Input
              value={smartcardNumber}
              onChange={(e) => {
                setSmartcardNumber(e.target.value)
                resetVerificationState()
              }}
              placeholder="Enter IUC / smartcard number"
              maxLength={20}
              className="border-slate-700 bg-slate-800 text-white"
            />
          </div>

          <div className="flex gap-3">
            <Button
              type="button"
              onClick={() => void verifyIucForSelectedOperator(normalizedSmartcard, selectedProvider?.serviceID || '')}
              disabled={isVerifying || !selectedProvider || !isDetectableSmartcard(normalizedSmartcard)}
              className="flex-1 bg-orange-600 text-white hover:bg-orange-700"
            >
              {isVerifying ? 'Verifying...' : 'Verify IUC Number'}
            </Button>

            <Button
              type="button"
              onClick={() => void loadProviders()}
              disabled={isLoadingProviders}
              variant="outline"
              className="border-slate-700 bg-slate-800 text-white hover:bg-slate-700"
            >
              {isLoadingProviders ? 'Refreshing...' : 'Reload Packages'}
            </Button>
          </div>

          <div className="rounded-xl border border-orange-500/30 bg-orange-500/10 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-full border border-orange-400/40 bg-white p-2">
                {providerLogo ? (
                  <Image
                    src={providerLogo}
                    alt={selectedProvider?.name || 'Cable provider logo'}
                    width={48}
                    height={48}
                    className="h-12 w-12 object-contain"
                    unoptimized
                  />
                ) : (
                  <span className="text-xl">📺</span>
                )}
              </div>

              <div className="min-w-0">
                <p className="text-xs uppercase tracking-wide text-orange-300">IUC Verification</p>
                <p className="text-base font-semibold text-orange-400">
                  {isVerifying
                    ? 'Verifying customer name...'
                    : verifiedCustomerName
                      ? verifiedCustomerName
                      : 'Waiting for selected operator and valid IUC'}
                </p>
                <p className="text-xs text-orange-200/80">
                  {selectedProvider?.name ? `Selected operator: ${selectedProvider.name}` : 'Choose an operator first.'}
                </p>
              </div>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm text-slate-300">Verified Customer Name</label>
            <Input
              value={verifiedCustomerName}
              readOnly
              placeholder="Verified customer name will appear here"
              className="border-slate-700 bg-slate-800 text-white"
            />
          </div>

          {verifiedBouquet ? (
            <div className="rounded-md border border-slate-700 bg-slate-800 p-3 text-sm text-slate-300">
              <div>Current Bouquet: {verifiedBouquet}</div>
              {verifiedDueDate ? <div className="mt-1 text-xs text-slate-400">Due Date: {verifiedDueDate}</div> : null}
            </div>
          ) : null}

          <div>
            <label className="mb-2 block text-sm text-slate-300">Bouquet / Package</label>
            <select
              value={selectedPlanCode}
              onChange={(e) => setSelectedPlanCode(e.target.value)}
              disabled={!selectedProvider || selectedProvider.plans.length === 0}
              className="w-full rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-white"
            >
              <option value="">
                {!selectedProvider
                  ? 'Select operator first'
                  : selectedProvider.plans.length === 0
                    ? 'No packages loaded yet'
                    : 'Choose package'}
              </option>
              {(selectedProvider?.plans || []).map((plan) => (
                <option key={plan.code} value={plan.code}>
                  {plan.name} - ₦{Number(plan.amount).toLocaleString()}
                </option>
              ))}
            </select>
          </div>

          {selectedPlan ? (
            <div className="rounded-md border border-slate-700 bg-slate-800 p-3 text-sm text-slate-300">
              <div className="flex items-center justify-between gap-4">
                <span className="font-medium">{selectedPlan.name}</span>
                <span className="font-semibold text-emerald-400">₦{Number(selectedPlan.amount).toLocaleString()}</span>
              </div>
            </div>
          ) : null}

          <div>
            <label className="mb-2 block text-sm text-slate-300">Phone Number</label>
            <Input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Enter phone number"
              className="border-slate-700 bg-slate-800 text-white"
            />
          </div>

          <Button
            type="button"
            onClick={handlePurchase}
            disabled={!canBuy}
            className="w-full bg-blue-600 hover:bg-blue-700"
          >
            {isBuying
              ? 'Processing...'
              : `Subscribe ${selectedPlan ? `₦${Number(selectedPlan.amount).toLocaleString()}` : ''}`}
          </Button>

          {message ? (
            <div className="rounded-md border border-orange-500/20 bg-orange-500/10 p-3 text-sm text-orange-300">
              {message}
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}