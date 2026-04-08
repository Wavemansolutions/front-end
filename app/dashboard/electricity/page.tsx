'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import ServiceBackButton from '@/components/dashboard/service-back-button'
import TransactionSuccessFlash from '@/components/transaction-success-flash'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { createClient } from '@/lib/supabase/client'

type ElectricityProvider = {
  id: string
  name: string
  serviceID: string
}

type VerificationResult = {
  success: true
  provider: ElectricityProvider
  customerName: string
  meterNumber: string
  address?: string | null
  meterType?: string | null
  serviceBand?: string | null
}

const STATIC_PROVIDERS: ElectricityProvider[] = [
  { id: 'ikeja-electric', name: 'IKEDC', serviceID: 'ikeja-electric' },
  { id: 'eko-electric', name: 'EKEDC', serviceID: 'eko-electric' },
  { id: 'abuja-electric', name: 'AEDC', serviceID: 'abuja-electric' },
  { id: 'kano-electric', name: 'KEDCO', serviceID: 'kano-electric' },
  { id: 'portharcourt-electric', name: 'PHED', serviceID: 'portharcourt-electric' },
  { id: 'jos-electric', name: 'JED', serviceID: 'jos-electric' },
  { id: 'ibadan-electric', name: 'IBEDC', serviceID: 'ibadan-electric' },
  { id: 'kaduna-electric', name: 'KAEDCO', serviceID: 'kaduna-electric' },
  { id: 'benin-electric', name: 'BEDC', serviceID: 'benin-electric' },
  { id: 'enugu-electric', name: 'EEDC', serviceID: 'enugu-electric' },
  { id: 'yola-electric', name: 'YEDC', serviceID: 'yola-electric' },
  { id: 'aba-electric', name: 'ABA', serviceID: 'aba-electric' },
]

const PROVIDER_LOGOS: Record<string, string> = {
  'ikeja-electric': 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8b/Ikeja_Electric_Logo.png/512px-Ikeja_Electric_Logo.png',
  'eko-electric': 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2e/Eko_Electricity_Distribution_Company_logo.png/512px-Eko_Electricity_Distribution_Company_logo.png',
  'abuja-electric': 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/54/Abuja_Electricity_Distribution_Company_logo.png/512px-Abuja_Electricity_Distribution_Company_logo.png',
  'kano-electric': 'https://via.placeholder.com/96?text=KEDCO',
  'portharcourt-electric': 'https://via.placeholder.com/96?text=PHED',
  'jos-electric': 'https://via.placeholder.com/96?text=JED',
  'ibadan-electric': 'https://via.placeholder.com/96?text=IBEDC',
  'kaduna-electric': 'https://via.placeholder.com/96?text=KAEDCO',
  'benin-electric': 'https://via.placeholder.com/96?text=BEDC',
  'enugu-electric': 'https://via.placeholder.com/96?text=EEDC',
  'yola-electric': 'https://via.placeholder.com/96?text=YEDC',
  'aba-electric': 'https://via.placeholder.com/96?text=ABA',
}

function normalizeMeterNumber(value: string) {
  return String(value || '').replace(/\D/g, '').slice(0, 20)
}

function normalizePhone(value: string) {
  return String(value || '').replace(/\D/g, '').slice(0, 15)
}

function isDetectableMeter(value: string) {
  return normalizeMeterNumber(value).length >= 8
}

export default function ElectricityPage() {
  const supabase = createClient()
  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || ''

  const [providers, setProviders] = useState<ElectricityProvider[]>(STATIC_PROVIDERS)
  const [selectedProviderId, setSelectedProviderId] = useState('')
  const [meterNumber, setMeterNumber] = useState('')
  const [phone, setPhone] = useState('')
  const [amount, setAmount] = useState('')
  const [meterType, setMeterType] = useState<'prepaid' | 'postpaid'>('prepaid')

  const [verifiedCustomerName, setVerifiedCustomerName] = useState('')
  const [verifiedAddress, setVerifiedAddress] = useState('')
  const [verifiedServiceBand, setVerifiedServiceBand] = useState('')
  const [verifiedMeterType, setVerifiedMeterType] = useState('')
  const [message, setMessage] = useState('')

  const [isLoadingProviders, setIsLoadingProviders] = useState(false)
  const [isVerifying, setIsVerifying] = useState(false)
  const [isBuying, setIsBuying] = useState(false)

  const [successOpen, setSuccessOpen] = useState(false)
  const [successTitle, setSuccessTitle] = useState('Transaction Successful')
  const [successMessage, setSuccessMessage] = useState('Your electricity purchase was completed successfully.')

  const didLoadProviders = useRef(false)
  const verifyTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const lastVerifiedKeyRef = useRef('')
  const activeVerifyRequestRef = useRef(0)

  const normalizedMeterNumber = useMemo(() => normalizeMeterNumber(meterNumber), [meterNumber])
  const normalizedPhone = useMemo(() => normalizePhone(phone), [phone])

  const selectedProvider = useMemo(() => {
    return providers.find((item) => item.id === selectedProviderId) || null
  }, [providers, selectedProviderId])

  const selectedServiceID = selectedProvider?.serviceID || ''
  const providerLogo = selectedProvider ? PROVIDER_LOGOS[selectedProvider.id] || '' : ''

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
    setVerifiedAddress('')
    setVerifiedServiceBand('')
    setVerifiedMeterType('')
    lastVerifiedKeyRef.current = ''
  }

  const loadProviders = async () => {
    try {
      setIsLoadingProviders(true)
      setMessage('')

      const res = await fetch(`${backendUrl}/api/electricity/providers`)
      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Failed to load electricity providers')
      }

      if (Array.isArray(data) && data.length > 0) {
        setProviders(data)
      } else {
        setProviders(STATIC_PROVIDERS)
      }
    } catch (error: any) {
      setProviders(STATIC_PROVIDERS)
      setMessage(error.message || 'Failed to load electricity providers')
    } finally {
      setIsLoadingProviders(false)
    }
  }

  const verifyMeterForSelectedOperator = async (meter: string, serviceID: string) => {
    if (!isDetectableMeter(meter)) {
      resetVerificationState()
      setMessage('Enter a valid meter number.')
      return
    }

    if (!serviceID) {
      resetVerificationState()
      setMessage('Select electricity operator first.')
      return
    }

    const verifyKey = `${serviceID}:${meter}`

    if (verifyKey === lastVerifiedKeyRef.current) {
      return
    }

    const requestId = Date.now()
    activeVerifyRequestRef.current = requestId
    setIsVerifying(true)

    try {
      const res = await fetch(`${backendUrl}/api/electricity/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          meterNumber: meter,
          serviceID,
        }),
      })

      const data: VerificationResult | { error?: string } = await res.json()

      if (activeVerifyRequestRef.current !== requestId) {
        return
      }

      if (!res.ok || !('success' in data)) {
        throw new Error((data as any)?.error || 'Meter verification failed')
      }

      setVerifiedCustomerName(data.customerName || '')
      setVerifiedAddress(data.address || '')
      setVerifiedServiceBand(data.serviceBand || '')
      setVerifiedMeterType(data.meterType || '')
      if (data.meterType === 'prepaid' || data.meterType === 'postpaid') {
        setMeterType(data.meterType)
      }

      setMessage(`Verified successfully: ${data.customerName}`)
      lastVerifiedKeyRef.current = verifyKey
    } catch (error: any) {
      resetVerificationState()
      setMessage(error.message || 'Could not verify this meter number')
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
    resetVerificationState()
    setMessage('')
  }, [selectedProviderId])

  useEffect(() => {
    if (!normalizedMeterNumber || !selectedServiceID) {
      if (verifyTimeoutRef.current) clearTimeout(verifyTimeoutRef.current)
      resetVerificationState()
      return
    }

    if (!isDetectableMeter(normalizedMeterNumber)) {
      if (verifyTimeoutRef.current) clearTimeout(verifyTimeoutRef.current)
      resetVerificationState()
      return
    }

    if (verifyTimeoutRef.current) clearTimeout(verifyTimeoutRef.current)

    verifyTimeoutRef.current = setTimeout(() => {
      void verifyMeterForSelectedOperator(normalizedMeterNumber, selectedServiceID)
    }, 700)

    return () => {
      if (verifyTimeoutRef.current) clearTimeout(verifyTimeoutRef.current)
    }
  }, [normalizedMeterNumber, selectedServiceID])

  const handlePurchase = async () => {
    try {
      if (!backendUrl) {
        setMessage('Backend URL is missing. Set NEXT_PUBLIC_BACKEND_URL.')
        return
      }

      if (!selectedProvider) {
        setMessage('Select an electricity operator.')
        return
      }

      if (!selectedServiceID) {
        setMessage('Electricity operator is required.')
        return
      }

      if (!verifiedCustomerName) {
        setMessage('Verify the meter number first.')
        return
      }

      if (!normalizedPhone) {
        setMessage('Enter your phone number.')
        return
      }

      const numericAmount = Number(amount)
      if (Number.isNaN(numericAmount) || numericAmount <= 0) {
        setMessage('Enter a valid amount.')
        return
      }

      setIsBuying(true)
      setMessage('')

      const token = await getFreshAccessToken()

      const payload = {
        meterNumber: normalizedMeterNumber,
        serviceID: selectedServiceID,
        meterType,
        amount: numericAmount,
        phone: normalizedPhone,
        customerName: verifiedCustomerName,
      }

      const res = await fetch(`${backendUrl}/api/electricity/purchase`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      })

      const data = await res.json()

      if (res.status === 401) {
        throw new Error('Your session has expired. Please log in again.')
      }

      if (!res.ok || data.success !== true) {
        throw new Error(data.error || 'Electricity purchase failed')
      }

      setMessage(
        data.pending
          ? `Purchase submitted. ₦${Number(data.bonusAmount || 1).toFixed(2)} bonus added. New balance: ₦${Number(
              data.balance || 0
            ).toLocaleString()}.`
          : `Electricity purchase successful. Token: ${data.token || 'N/A'}`
      )

      openSuccess(
        data.pending ? 'Electricity Purchase Submitted' : 'Electricity Purchase Successful',
        data.token
          ? `Purchase successful for ${data.customerName || verifiedCustomerName}. Token: ${data.token}`
          : `Purchase successful for ${data.customerName || verifiedCustomerName}.`
      )
    } catch (error: any) {
      setMessage(error.message || 'Electricity purchase failed')
    } finally {
      setIsBuying(false)
    }
  }

  const canBuy =
    normalizedMeterNumber.length >= 8 &&
    verifiedCustomerName !== '' &&
    selectedProvider !== null &&
    selectedServiceID !== '' &&
    normalizedPhone !== '' &&
    amount !== '' &&
    !isBuying

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6">
      <TransactionSuccessFlash
        open={successOpen}
        onClose={() => setSuccessOpen(false)}
        title={successTitle}
        message={successMessage}
      />

      <ServiceBackButton />

      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-white">Electricity</h1>
        <p className="text-slate-400 mt-1">
          Select operator, verify meter name, then complete payment.
        </p>
      </div>

      <Card className="bg-slate-900 border-slate-800 text-white">
        <CardHeader>
          <CardTitle>Buy Electricity</CardTitle>
          <CardDescription className="text-slate-400">
            The operator label may show PHED, AEDC, IKEDC, but the app sends the correct VTpass service ID.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300">
            Buy electricity and get <span className="font-semibold">₦1 bonus</span> added to your wallet after every successful purchase.
          </div>

          <div>
            <label className="text-sm text-slate-300 block mb-3">Electricity Operator</label>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {providers.map((provider) => {
                const active = provider.id === selectedProviderId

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
                        <Image
                          src={PROVIDER_LOGOS[provider.id] || 'https://via.placeholder.com/96?text=DISCO'}
                          alt={provider.name}
                          width={48}
                          height={48}
                          className="h-12 w-12 object-contain"
                          unoptimized
                        />
                      </div>

                      <div>
                        <p className="font-semibold text-white">{provider.name}</p>
                        <p className="text-xs text-slate-400">{provider.serviceID}</p>
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <label className="text-sm text-slate-300 block mb-2">Meter Number</label>
            <Input
              value={meterNumber}
              onChange={(e) => {
                setMeterNumber(e.target.value)
                resetVerificationState()
              }}
              placeholder="Enter meter number"
              maxLength={20}
              className="bg-slate-800 border-slate-700 text-white"
            />
          </div>

          <div className="flex gap-3">
            <Button
              type="button"
              onClick={() => void verifyMeterForSelectedOperator(normalizedMeterNumber, selectedServiceID)}
              disabled={isVerifying || !selectedProvider || !selectedServiceID || !isDetectableMeter(normalizedMeterNumber)}
              className="flex-1 bg-orange-600 text-white hover:bg-orange-700"
            >
              {isVerifying ? 'Verifying...' : 'Verify Meter Number'}
            </Button>

            <Button
              type="button"
              onClick={() => void loadProviders()}
              disabled={isLoadingProviders}
              variant="outline"
              className="border-slate-700 bg-slate-800 text-white hover:bg-slate-700"
            >
              {isLoadingProviders ? 'Refreshing...' : 'Reload Operators'}
            </Button>
          </div>

          <div className="rounded-xl border border-orange-500/30 bg-orange-500/10 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-full border border-orange-400/40 bg-white p-2">
                {providerLogo ? (
                  <Image
                    src={providerLogo}
                    alt={selectedProvider?.name || 'Electricity provider logo'}
                    width={48}
                    height={48}
                    className="h-12 w-12 object-contain"
                    unoptimized
                  />
                ) : (
                  <span className="text-xl">⚡</span>
                )}
              </div>

              <div className="min-w-0">
                <p className="text-xs uppercase tracking-wide text-orange-300">Meter Verification</p>
                <p className="text-base font-semibold text-orange-400">
                  {isVerifying
                    ? 'Verifying customer name...'
                    : verifiedCustomerName
                      ? verifiedCustomerName
                      : 'Waiting for selected operator and valid meter number'}
                </p>
                <p className="text-xs text-orange-200/80">
                  {selectedProvider?.name
                    ? `Selected operator: ${selectedProvider.name} (${selectedServiceID})`
                    : 'Choose an operator first.'}
                </p>
              </div>
            </div>
          </div>

          <div>
            <label className="text-sm text-slate-300 block mb-2">Verified Customer Name</label>
            <Input
              value={verifiedCustomerName}
              readOnly
              placeholder="Verified customer name will appear here"
              className="bg-slate-800 border-slate-700 text-white"
            />
          </div>

          {verifiedAddress || verifiedServiceBand || verifiedMeterType ? (
            <div className="rounded-md border border-slate-700 bg-slate-800 p-3 text-sm text-slate-300 space-y-1">
              {verifiedAddress ? <div>Address: {verifiedAddress}</div> : null}
              {verifiedServiceBand ? <div>Service Band: {verifiedServiceBand}</div> : null}
              {verifiedMeterType ? <div>Meter Type From Verify: {verifiedMeterType}</div> : null}
            </div>
          ) : null}

          <div>
            <label className="text-sm text-slate-300 block mb-2">Meter Type</label>
            <select
              value={meterType}
              onChange={(e) => setMeterType(e.target.value as 'prepaid' | 'postpaid')}
              className="w-full rounded-md bg-slate-800 border border-slate-700 text-white px-3 py-2"
            >
              <option value="prepaid">Prepaid</option>
              <option value="postpaid">Postpaid</option>
            </select>
          </div>

          <div>
            <label className="text-sm text-slate-300 block mb-2">Amount</label>
            <Input
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))}
              placeholder="Enter amount"
              className="bg-slate-800 border-slate-700 text-white"
            />
          </div>

          <div>
            <label className="text-sm text-slate-300 block mb-2">Phone Number</label>
            <Input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Enter phone number"
              className="bg-slate-800 border-slate-700 text-white"
            />
          </div>

          <Button
            type="button"
            onClick={handlePurchase}
            disabled={!canBuy}
            className="w-full bg-blue-600 hover:bg-blue-700"
          >
            {isBuying ? 'Processing...' : 'Buy Electricity'}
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