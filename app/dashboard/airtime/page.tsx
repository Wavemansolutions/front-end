'use client'

import { useEffect, useRef, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import TransactionSuccessFlash from '@/components/transaction-success-flash'

type ProviderOperator = {
  id?: number
  operatorId?: number
  name: string
}

function getStoredToken() {
  if (typeof window === 'undefined') return null
  return localStorage.getItem('telecom_token')
}

function normalizePhone(value: string) {
  const digits = value.replace(/\D/g, '')

  if (digits.startsWith('234') && digits.length >= 13) {
    return `0${digits.slice(3)}`
  }

  return digits
}

function isDetectableNigeriaNumber(value: string) {
  const normalized = normalizePhone(value)
  return normalized.length >= 11 && normalized.startsWith('0')
}

export default function AirtimePage() {
  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL

  const [phoneNumber, setPhoneNumber] = useState('')
  const [countryCode] = useState('NG')
  const [amount, setAmount] = useState('')
  const [message, setMessage] = useState('')
  const [operators, setOperators] = useState<ProviderOperator[]>([])
  const [selectedOperatorId, setSelectedOperatorId] = useState('')
  const [detectedOperator, setDetectedOperator] = useState<ProviderOperator | null>(null)
  const [isLoadingOperators, setIsLoadingOperators] = useState(false)
  const [isDetecting, setIsDetecting] = useState(false)
  const [isBuying, setIsBuying] = useState(false)
  const [successOpen, setSuccessOpen] = useState(false)

  const didLoadOperators = useRef(false)

  useEffect(() => {
    if (didLoadOperators.current) return
    didLoadOperators.current = true
    void loadOperators()
  }, [])

  const loadOperators = async () => {
    try {
      setIsLoadingOperators(true)
      setMessage('')

      const res = await fetch(`${backendUrl}/api/airtime/operators/NG`)
      const data = await res.json()

      if (!res.ok) throw new Error(data.error || 'Failed to load airtime operators')

      const nextOperators = Array.isArray(data) ? data : []
      setOperators(nextOperators)

      if (!nextOperators.length) {
        setMessage('No airtime operators returned')
      }
    } catch (error: any) {
      setMessage(error.message || 'Failed to load airtime operators')
    } finally {
      setIsLoadingOperators(false)
    }
  }

  const handleDetectOperator = async () => {
    try {
      const normalizedPhone = normalizePhone(phoneNumber)
      if (!isDetectableNigeriaNumber(normalizedPhone)) {
        setMessage('Enter a valid Nigerian number')
        return
      }

      if (!operators.length) {
        await loadOperators()
      }

      setIsDetecting(true)

      const res = await fetch(`${backendUrl}/api/airtime/detect-operator`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: normalizedPhone, countryCode }),
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Operator detection failed')

      const detectedId = String(data.operatorId || data.id || '')
      const matchedOperator =
        operators.find((op) => String(op.operatorId || op.id) === detectedId) || data

      setDetectedOperator(matchedOperator)
      setSelectedOperatorId(detectedId)
      setMessage(`Detected operator: ${matchedOperator.name}`)
    } catch {
      setDetectedOperator(null)
      setMessage('Auto-detect failed. Select operator manually below.')
    } finally {
      setIsDetecting(false)
    }
  }

  const handleBuyAirtime = async () => {
    try {
      const token = getStoredToken()
      if (!token) {
        setMessage('You are not logged in. Please log in again.')
        return
      }

      const normalizedPhone = normalizePhone(phoneNumber)
      const numericAmount = Number(amount)

      if (!normalizedPhone || !selectedOperatorId || !numericAmount) {
        setMessage('Fill phone number, select network, and enter amount')
        return
      }

      setIsBuying(true)

      const res = await fetch(`${backendUrl}/api/airtime/purchase`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          phone: normalizedPhone,
          countryCode: 'NG',
          operatorId: Number(selectedOperatorId),
          amount: numericAmount,
        }),
      })

      const data = await res.json()
      if (!res.ok || data.success !== true) {
        throw new Error(data.error || 'Airtime purchase failed')
      }

      setMessage(`Airtime purchase successful. New balance: ₦${Number(data.balance || 0).toLocaleString()}`)
      setSuccessOpen(true)
    } catch (error: any) {
      setMessage(error.message || 'Airtime purchase failed')
    } finally {
      setIsBuying(false)
    }
  }

  const canBuy = normalizePhone(phoneNumber).length >= 11 && selectedOperatorId !== '' && Number(amount) > 0

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6">
      <TransactionSuccessFlash
        open={successOpen}
        onClose={() => setSuccessOpen(false)}
        title="Airtime Purchase Successful"
        message="Your airtime order was completed successfully."
      />

      <Card className="bg-slate-900 border-slate-800 text-white max-w-2xl">
        <CardHeader>
          <CardTitle>Airtime</CardTitle>
          <CardDescription className="text-slate-400">
            Recharge any supported network from this standalone airtime page.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm text-slate-300 block mb-2">Phone Number</label>
            <Input
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="08012345678"
              className="bg-slate-800 border-slate-700 text-white"
            />
          </div>

          <Button
            type="button"
            onClick={handleDetectOperator}
            disabled={isDetecting || isLoadingOperators}
            className="w-full bg-slate-700 hover:bg-slate-600"
          >
            {isDetecting ? 'Detecting...' : 'Auto Detect Operator'}
          </Button>

          {detectedOperator ? (
            <div className="rounded-md border border-slate-700 bg-slate-800 p-3 text-sm text-slate-300">
              Detected: {detectedOperator.name}
            </div>
          ) : null}

          <div>
            <label className="text-sm text-slate-300 block mb-2">Network</label>
            <select
              value={selectedOperatorId}
              onChange={(e) => setSelectedOperatorId(e.target.value)}
              className="w-full rounded-md bg-slate-800 border border-slate-700 text-white px-3 py-2"
            >
              <option value="">Choose network</option>
              {operators.map((operator) => (
                <option key={String(operator.operatorId || operator.id)} value={String(operator.operatorId || operator.id)}>
                  {operator.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-sm text-slate-300 block mb-2">Amount</label>
            <Input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="100"
              className="bg-slate-800 border-slate-700 text-white"
            />
          </div>

          <Button
            type="button"
            onClick={handleBuyAirtime}
            disabled={!canBuy || isBuying}
            className="w-full bg-blue-600 hover:bg-blue-700"
          >
            {isBuying ? 'Processing...' : `Buy Airtime ${amount ? `₦${amount}` : ''}`}
          </Button>

          {message ? <div className="text-sm text-slate-300">{message}</div> : null}
        </CardContent>
      </Card>
    </div>
  )
}
