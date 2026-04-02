'use client'

import { useEffect, useMemo, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import TransactionSuccessFlash from '@/components/transaction-success-flash'

type CableProvider = {
  code: string
  name: string
}

type CablePlan = {
  planId: string
  name: string
  amount: number
  fixedPrice?: boolean
}

function getStoredToken() {
  if (typeof window === 'undefined') return null
  return localStorage.getItem('telecom_token')
}

function normalizePhone(value: string) {
  const digits = value.replace(/\D/g, '')
  if (digits.startsWith('234')) return digits
  if (digits.startsWith('0')) return `234${digits.slice(1)}`
  if (digits.length === 10) return `234${digits}`
  return digits
}

export default function CablePage() {
  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL

  const [providers, setProviders] = useState<CableProvider[]>([])
  const [plans, setPlans] = useState<CablePlan[]>([])
  const [providerCode, setProviderCode] = useState('')
  const [smartcardNumber, setSmartcardNumber] = useState('')
  const [phone, setPhone] = useState('')
  const [planId, setPlanId] = useState('')
  const [amount, setAmount] = useState('')
  const [customerName, setCustomerName] = useState('')
  const [message, setMessage] = useState('')
  const [isLoadingProviders, setIsLoadingProviders] = useState(false)
  const [isLoadingPlans, setIsLoadingPlans] = useState(false)
  const [isVerifying, setIsVerifying] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [successOpen, setSuccessOpen] = useState(false)

  useEffect(() => {
    void loadProviders()
  }, [])

  useEffect(() => {
    if (!providerCode) {
      setPlans([])
      setPlanId('')
      setAmount('')
      return
    }

    void loadPlans(providerCode)
  }, [providerCode])

  const selectedPlan = useMemo(() => plans.find((item) => item.planId === planId) || null, [plans, planId])

  const loadProviders = async () => {
    try {
      setIsLoadingProviders(true)
      const res = await fetch(`${backendUrl}/api/cable/providers`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to load cable providers')
      setProviders(Array.isArray(data) ? data : [])
    } catch (error: any) {
      setMessage(error.message || 'Failed to load cable providers')
    } finally {
      setIsLoadingProviders(false)
    }
  }

  const loadPlans = async (code: string) => {
    try {
      setIsLoadingPlans(true)
      setPlans([])
      setPlanId('')
      setAmount('')
      const res = await fetch(`${backendUrl}/api/cable/plans/${code}`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to load cable plans')
      const nextPlans = Array.isArray(data.plans) ? data.plans : []
      setPlans(nextPlans)
      setMessage(nextPlans.length ? 'Cable plans loaded successfully' : 'No cable plans found')
    } catch (error: any) {
      setMessage(error.message || 'Failed to load cable plans')
    } finally {
      setIsLoadingPlans(false)
    }
  }

  const verifyCustomer = async () => {
    try {
      if (!providerCode || !smartcardNumber.trim()) {
        setMessage('Select provider and enter smartcard number')
        return
      }

      setIsVerifying(true)
      const res = await fetch(`${backendUrl}/api/cable/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          providerCode,
          smartcardNumber: smartcardNumber.trim(),
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Cable verification failed')
      setCustomerName(data.customerName || '')
      setMessage(data.customerName ? `Verified: ${data.customerName}` : 'Smartcard verified successfully')
    } catch (error: any) {
      setCustomerName('')
      setMessage(error.message || 'Cable verification failed')
    } finally {
      setIsVerifying(false)
    }
  }

  const handlePurchase = async () => {
    try {
      const token = getStoredToken()
      if (!token) {
        setMessage('You are not logged in. Please log in again.')
        return
      }

      const normalizedPhone = normalizePhone(phone)
      const amountToPay = Number(amount || selectedPlan?.amount || 0)

      if (!providerCode || !smartcardNumber.trim() || !planId || !normalizedPhone) {
        setMessage('Select provider, enter smartcard number, your phone number, and choose a cable option')
        return
      }

      if (!amountToPay) {
        setMessage('Invalid cable amount')
        return
      }

      setIsProcessing(true)
      const res = await fetch(`${backendUrl}/api/cable/purchase`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          providerCode,
          smartcardNumber: smartcardNumber.trim(),
          planId,
          amount: amountToPay,
          phone: normalizedPhone,
        }),
      })
      const data = await res.json()
      if (!res.ok || data.success !== true) {
        throw new Error(data.error || 'Cable purchase failed')
      }

      setMessage(`Cable subscription successful. New balance: ₦${Number(data.balance || 0).toLocaleString()}`)
      setSuccessOpen(true)
    } catch (error: any) {
      setMessage(error.message || 'Cable purchase failed')
    } finally {
      setIsProcessing(false)
    }
  }

  useEffect(() => {
    if (selectedPlan) {
      setAmount(String(selectedPlan.amount || ''))
    }
  }, [selectedPlan])

  const canSubmit = Boolean(providerCode && smartcardNumber.trim() && planId && normalizePhone(phone) && Number(amount || selectedPlan?.amount || 0) > 0)

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6">
      <TransactionSuccessFlash
        open={successOpen}
        onClose={() => setSuccessOpen(false)}
        title="Cable Subscription Successful"
        message="Your cable subscription was completed successfully."
      />

      <Card className="bg-slate-900 border-slate-800 text-white max-w-3xl">
        <CardHeader>
          <CardTitle>Cable</CardTitle>
          <CardDescription className="text-slate-400">
            Subscribe to DStv, GOtv, and StarTimes from the standalone cable page.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm text-slate-300 block mb-2">Provider</label>
            <select
              value={providerCode}
              onChange={(e) => setProviderCode(e.target.value)}
              className="w-full rounded-md bg-slate-800 border border-slate-700 text-white px-3 py-2"
              disabled={isLoadingProviders}
            >
              <option value="">{isLoadingProviders ? 'Loading providers...' : 'Choose provider'}</option>
              {providers.map((provider) => (
                <option key={provider.code} value={provider.code}>
                  {provider.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-sm text-slate-300 block mb-2">Smartcard Number</label>
            <Input
              value={smartcardNumber}
              onChange={(e) => setSmartcardNumber(e.target.value)}
              placeholder="Enter smartcard number"
              className="bg-slate-800 border-slate-700 text-white"
            />
          </div>

          <Button type="button" onClick={verifyCustomer} disabled={isVerifying} className="w-full bg-slate-700 hover:bg-slate-600">
            {isVerifying ? 'Verifying...' : 'Verify Smartcard'}
          </Button>

          {customerName ? (
            <div className="rounded-md border border-slate-700 bg-slate-800 p-3 text-sm text-slate-300">
              Customer: {customerName}
            </div>
          ) : null}

          <div>
            <label className="text-sm text-slate-300 block mb-2">Cable Plan</label>
            <select
              value={planId}
              onChange={(e) => setPlanId(e.target.value)}
              className="w-full rounded-md bg-slate-800 border border-slate-700 text-white px-3 py-2"
              disabled={!providerCode || isLoadingPlans}
            >
              <option value="">{isLoadingPlans ? 'Loading plans...' : 'Choose cable plan'}</option>
              {plans.map((plan) => (
                <option key={plan.planId} value={plan.planId}>
                  {plan.name} - ₦{Number(plan.amount || 0).toLocaleString()}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-sm text-slate-300 block mb-2">Phone Number</label>
            <Input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="08012345678"
              className="bg-slate-800 border-slate-700 text-white"
            />
          </div>

          <div>
            <label className="text-sm text-slate-300 block mb-2">Amount</label>
            <Input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Enter amount"
              className="bg-slate-800 border-slate-700 text-white"
            />
          </div>

          <Button type="button" onClick={handlePurchase} disabled={!canSubmit || isProcessing} className="w-full bg-blue-600 hover:bg-blue-700">
            {isProcessing ? 'Processing...' : 'Subscribe Cable'}
          </Button>

          {message ? <div className="text-sm text-slate-300">{message}</div> : null}
        </CardContent>
      </Card>
    </div>
  )
}
