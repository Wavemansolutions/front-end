'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import TransactionSuccessFlash from '@/components/transaction-success-flash'

type ElectricityProvider = {
  code: string
  name: string
}

type MeterType = 'prepaid' | 'postpaid'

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

export default function ElectricityPage() {
  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL

  const [providers, setProviders] = useState<ElectricityProvider[]>([])
  const [providerCode, setProviderCode] = useState('')
  const [meterType, setMeterType] = useState<MeterType>('prepaid')
  const [meterNumber, setMeterNumber] = useState('')
  const [phone, setPhone] = useState('')
  const [amount, setAmount] = useState('')
  const [customerName, setCustomerName] = useState('')
  const [message, setMessage] = useState('')
  const [isLoadingProviders, setIsLoadingProviders] = useState(false)
  const [isVerifying, setIsVerifying] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [successOpen, setSuccessOpen] = useState(false)

  useEffect(() => {
    void loadProviders()
  }, [])

  const loadProviders = async () => {
    try {
      setIsLoadingProviders(true)
      const res = await fetch(`${backendUrl}/api/electricity/providers`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to load electricity providers')
      setProviders(Array.isArray(data) ? data : [])
    } catch (error: any) {
      setMessage(error.message || 'Failed to load electricity providers')
    } finally {
      setIsLoadingProviders(false)
    }
  }

  const verifyMeter = async () => {
    try {
      if (!providerCode || !meterNumber.trim() || !meterType) {
        setMessage('Select disco, meter type, and enter meter number')
        return
      }

      setIsVerifying(true)
      const res = await fetch(`${backendUrl}/api/electricity/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          providerCode,
          meterNumber: meterNumber.trim(),
          meterType,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Meter verification failed')
      setCustomerName(data.customerName || '')
      setMessage(data.customerName ? `Verified: ${data.customerName}` : 'Meter verified successfully')
    } catch (error: any) {
      setCustomerName('')
      setMessage(error.message || 'Meter verification failed')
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
      const numericAmount = Number(amount)

      if (!providerCode || !meterNumber.trim() || !meterType || !normalizedPhone || !numericAmount) {
        setMessage('Select disco, meter type, meter number, phone number, and amount')
        return
      }

      setIsProcessing(true)
      const res = await fetch(`${backendUrl}/api/electricity/purchase`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          providerCode,
          meterNumber: meterNumber.trim(),
          meterType,
          amount: numericAmount,
          phone: normalizedPhone,
        }),
      })
      const data = await res.json()
      if (!res.ok || data.success !== true) {
        throw new Error(data.error || 'Electricity purchase failed')
      }

      const tokenText = data.token ? ` Token: ${data.token}` : ''
      const unitsText = data.units ? ` Units: ${data.units}.` : ''
      setMessage(`Electricity purchase successful.${unitsText}${tokenText}`)
      setSuccessOpen(true)
    } catch (error: any) {
      setMessage(error.message || 'Electricity purchase failed')
    } finally {
      setIsProcessing(false)
    }
  }

  const canSubmit = Boolean(providerCode && meterNumber.trim() && meterType && normalizePhone(phone) && Number(amount) > 0)

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6">
      <TransactionSuccessFlash
        open={successOpen}
        onClose={() => setSuccessOpen(false)}
        title="Electricity Purchase Successful"
        message="Your electricity payment was completed successfully."
      />

      <Card className="bg-slate-900 border-slate-800 text-white max-w-3xl">
        <CardHeader>
          <CardTitle>Electricity</CardTitle>
          <CardDescription className="text-slate-400">
            Pay prepaid or postpaid electricity bills from the standalone electricity page.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm text-slate-300 block mb-2">Disco</label>
            <select
              value={providerCode}
              onChange={(e) => setProviderCode(e.target.value)}
              className="w-full rounded-md bg-slate-800 border border-slate-700 text-white px-3 py-2"
              disabled={isLoadingProviders}
            >
              <option value="">{isLoadingProviders ? 'Loading discos...' : 'Choose disco'}</option>
              {providers.map((provider) => (
                <option key={provider.code} value={provider.code}>
                  {provider.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-sm text-slate-300 block mb-2">Meter Type</label>
            <select
              value={meterType}
              onChange={(e) => setMeterType(e.target.value as MeterType)}
              className="w-full rounded-md bg-slate-800 border border-slate-700 text-white px-3 py-2"
            >
              <option value="prepaid">Prepaid</option>
              <option value="postpaid">Postpaid</option>
            </select>
          </div>

          <div>
            <label className="text-sm text-slate-300 block mb-2">Meter Number</label>
            <Input
              value={meterNumber}
              onChange={(e) => setMeterNumber(e.target.value)}
              placeholder="Enter meter number"
              className="bg-slate-800 border-slate-700 text-white"
            />
          </div>

          <Button type="button" onClick={verifyMeter} disabled={isVerifying} className="w-full bg-slate-700 hover:bg-slate-600">
            {isVerifying ? 'Verifying...' : 'Verify Meter'}
          </Button>

          {customerName ? (
            <div className="rounded-md border border-slate-700 bg-slate-800 p-3 text-sm text-slate-300">
              Customer: {customerName}
            </div>
          ) : null}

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
              placeholder="1000"
              className="bg-slate-800 border-slate-700 text-white"
            />
          </div>

          <Button type="button" onClick={handlePurchase} disabled={!canSubmit || isProcessing} className="w-full bg-blue-600 hover:bg-blue-700">
            {isProcessing ? 'Processing...' : 'Buy Electricity'}
          </Button>

          {message ? <div className="text-sm text-slate-300 whitespace-pre-wrap">{message}</div> : null}
        </CardContent>
      </Card>
    </div>
  )
}
