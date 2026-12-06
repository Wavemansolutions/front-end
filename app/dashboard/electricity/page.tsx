'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import ServiceBackButton from '@/components/dashboard/service-back-button'
import TransactionSuccessFlash from '@/components/transaction-success-flash'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { createClient } from '@/lib/supabase/client'
import { useServiceStatus } from '@/lib/services/status'
import ServiceBlocked from '@/components/services/service-blocked'

type ElectricityProvider = {
  id: string
  name: string
  serviceID: string
  iconText?: string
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
  { id: 'ikeja-electric', name: 'IKEDC', serviceID: 'ikeja-electric', iconText: 'IE' },
  { id: 'eko-electric', name: 'EKEDC', serviceID: 'eko-electric', iconText: 'EK' },
  { id: 'abuja-electric', name: 'AEDC', serviceID: 'abuja-electric', iconText: 'AB' },
  { id: 'kano-electric', name: 'KEDCO', serviceID: 'kano-electric', iconText: 'KN' },
  { id: 'portharcourt-electric', name: 'PHED', serviceID: 'portharcourt-electric', iconText: 'PH' },
  { id: 'jos-electric', name: 'JED', serviceID: 'jos-electric', iconText: 'JS' },
  { id: 'ibadan-electric', name: 'IBEDC', serviceID: 'ibadan-electric', iconText: 'IB' },
  { id: 'kaduna-electric', name: 'KAEDCO', serviceID: 'kaduna-electric', iconText: 'KD' },
  { id: 'benin-electric', name: 'BEDC', serviceID: 'benin-electric', iconText: 'BN' },
  { id: 'enugu-electric', name: 'EEDC', serviceID: 'enugu-electric', iconText: 'EN' },
  { id: 'yola-electric', name: 'YEDC', serviceID: 'yola-electric', iconText: 'YL' },
  { id: 'aba-electric', name: 'ABA', serviceID: 'aba-electric', iconText: 'AA' },
]

function normalizeMeterNumber(value: string) {
  return String(value || '').replace(/\D/g, '').slice(0, 20)
}

function normalizePhone(value: string) {
  return String(value || '').replace(/\D/g, '').slice(0, 15)
}

function isDetectableMeter(value: string) {
  return normalizeMeterNumber(value).length >= 8
}

function DiscoIcon({ text }: { text: string }) {
  return (
    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-sm font-bold text-slate-900 shadow-sm">
      {text}
    </div>
  )
}

export default function ElectricityPage() {
  const serviceState = useServiceStatus('electricity')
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
  const [vtpassTransactionId, setVtpassTransactionId] = useState('')
  const [lastToken, setLastToken] = useState('')
  const [lastReference, setLastReference] = useState('')
  const [lastUnits, setLastUnits] = useState('')
  const [message, setMessage] = useState('')

  const [isLoadingProviders, setIsLoadingProviders] = useState(false)
  const [isVerifying, setIsVerifying] = useState(false)
  const [isBuying, setIsBuying] = useState(false)

  const [successOpen, setSuccessOpen] = useState(false)
  const [successTitle, setSuccessTitle] = useState('Transaction Successful')
  const [successSubtitle, setSuccessSubtitle] = useState('Your electricity purchase was completed successfully.')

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

  const openSuccess = (title: string, subtitle: string) => {
    setSuccessTitle(title)
    setSuccessSubtitle(subtitle)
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

  const verifyMeterForSelectedOperator = async (
    meter: string,
    serviceID: string,
    currentMeterType: 'prepaid' | 'postpaid'
  ) => {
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

    const verifyKey = `${serviceID}:${meter}:${currentMeterType}`

    if (verifyKey === lastVerifiedKeyRef.current) {
      return
    }

    const requestId = Date.now()
    activeVerifyRequestRef.current = requestId
    setIsVerifying(true)

    try {
      const token = await getFreshAccessToken()
      const res = await fetch(`${backendUrl}/api/electricity/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          meterNumber: meter,
          serviceID,
          meterType: currentMeterType,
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
      void verifyMeterForSelectedOperator(normalizedMeterNumber, selectedServiceID, meterType)
    }, 700)

    return () => {
      if (verifyTimeoutRef.current) clearTimeout(verifyTimeoutRef.current)
    }
  }, [normalizedMeterNumber, selectedServiceID, meterType])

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
      setVtpassTransactionId('')
      setLastToken('')
      setLastReference('')
      setLastUnits('')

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

      setVtpassTransactionId(String(data.vtpassTransactionId || ''))
      setLastToken(String(data.token || ''))
      setLastReference(String(data.reference || ''))
      setLastUnits(String(data.units || ''))

      setMessage(
        data.pending
          ? `Purchase submitted. ₦${Number(data.bonusAmount || 1).toFixed(2)} bonus added. New balance: ₦${Number(
              data.balance || 0
            ).toLocaleString()}. Reference: ${data.reference || 'N/A'}`
          : `Electricity purchase successful. Token: ${data.token || 'N/A'}`
      )

      openSuccess(
        data.pending ? 'Electricity Purchase Submitted' : 'Electricity Purchase Successful',
        data.token
          ? `Name: ${data.customerName || verifiedCustomerName} | Token: ${data.token} | Ref: ${
              data.reference || 'N/A'
            }`
          : `Name: ${data.customerName || verifiedCustomerName} | Ref: ${data.reference || 'N/A'}`
      )
    } catch (error: any) {
      setMessage(error.message || 'Electricity purchase failed')
    } finally {
      setIsBuying(false)
    }
  }

  if (serviceState.loading) {
    return <div className="p-6 text-sm text-slate-400">Loading service...</div>
  }

  if (serviceState.isBlocked) {
    return <ServiceBlocked title="Electricity" status={serviceState.status} reason={serviceState.reason} />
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
    <div className="space-y-6 p-4 sm:p-6 md:p-8">
      <TransactionSuccessFlash
        open={successOpen}
        onClose={() => setSuccessOpen(false)}
        title={successTitle}
        subtitle={successSubtitle}
      />

      <ServiceBackButton />

      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">Electricity</h1>
        <p className="mt-1 text-slate-400">
          Select operator, verify meter name, then complete payment.
        </p>
      </div>

      <Card className="border-slate-800 bg-slate-900 text-white">
        <CardHeader>
          <CardTitle>Buy Electricity</CardTitle>
          <CardDescription className="text-slate-400">
            Verify the meter first, then buy and save the token and transaction details to history.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300">
            Buy electricity and get <span className="font-semibold">₦1 bonus</span> added to your wallet after every successful purchase.
          </div>

          <div>
            <label className="mb-3 block text-sm text-slate-300">Electricity Operator</label>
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
                      <DiscoIcon text={provider.iconText || provider.name.slice(0, 2)} />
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
            <label className="mb-2 block text-sm text-slate-300">Meter Number</label>
            <Input
              value={meterNumber}
              onChange={(e) => {
                setMeterNumber(e.target.value)
                resetVerificationState()
              }}
              placeholder="Enter meter number"
              maxLength={20}
              className="border-slate-700 bg-slate-800 text-white"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm text-slate-300">Meter Type</label>
              <select
                value={meterType}
                onChange={(e) => setMeterType(e.target.value as 'prepaid' | 'postpaid')}
                className="w-full rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-white"
              >
                <option value="prepaid">Prepaid</option>
                <option value="postpaid">Postpaid</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">Phone Number</label>
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Enter phone number"
                className="border-slate-700 bg-slate-800 text-white"
              />
            </div>
          </div>

          <div className="flex gap-3">
            <Button
              type="button"
              onClick={() => void verifyMeterForSelectedOperator(normalizedMeterNumber, selectedServiceID, meterType)}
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
              <DiscoIcon text={selectedProvider?.iconText || '⚡'} />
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
            <label className="mb-2 block text-sm text-slate-300">Verified Customer Name</label>
            <Input
              value={verifiedCustomerName}
              readOnly
              placeholder="Verified customer name will appear here"
              className="border-slate-700 bg-slate-800 text-white"
            />
          </div>

          {verifiedAddress || verifiedServiceBand || verifiedMeterType ? (
            <div className="space-y-1 rounded-md border border-slate-700 bg-slate-800 p-3 text-sm text-slate-300">
              {verifiedAddress ? <div>Address: {verifiedAddress}</div> : null}
              {verifiedServiceBand ? <div>Service Band: {verifiedServiceBand}</div> : null}
              {verifiedMeterType ? <div>Meter Type From Verify: {verifiedMeterType}</div> : null}
            </div>
          ) : null}

          <div>
            <label className="mb-2 block text-sm text-slate-300">Amount</label>
            <Input
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))}
              placeholder="Enter amount"
              className="border-slate-700 bg-slate-800 text-white"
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

          {lastReference || lastToken || vtpassTransactionId ? (
            <div className="space-y-2 rounded-md border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-300">
              <p className="font-semibold">Last Electricity Purchase</p>
              {lastReference ? <p>Reference: {lastReference}</p> : null}
              {vtpassTransactionId ? <p>Transaction ID: {vtpassTransactionId}</p> : null}
              {lastToken ? <p>Token: {lastToken}</p> : null}
              {lastUnits ? <p>Units: {lastUnits}</p> : null}
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}