'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import ServiceBackButton from '@/components/dashboard/service-back-button'
import TransactionSuccessFlash from '@/components/transaction-success-flash'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

type AirtimeOperator = {
  id?: number
  operatorId?: number
  name: string
  logoUrls?: string[]
  data?: boolean
  bundle?: boolean
  localFixedAmounts?: number[]
  localFixedAmountsDescriptions?: Record<string, string>
}

function getStoredToken() {
  if (typeof window === 'undefined') return null
  return localStorage.getItem('telecom_token') || localStorage.getItem('token')
}

function normalizePhone(value: string) {
  const digits = value.replace(/\D/g, '')

  if (digits.startsWith('234') && digits.length >= 13) {
    return `0${digits.slice(3, 13)}`
  }

  if (digits.startsWith('0')) {
    return digits.slice(0, 11)
  }

  return digits.slice(0, 11)
}

function isDetectableNigeriaNumber(value: string) {
  const normalized = normalizePhone(value)
  return normalized.length === 11 && normalized.startsWith('0')
}

export default function AirtimePage() {
  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL

  const [phoneNumber, setPhoneNumber] = useState('')
  const [countryCode] = useState('NG')
  const [amount, setAmount] = useState('')

  const [operators, setOperators] = useState<AirtimeOperator[]>([])
  const [selectedOperatorId, setSelectedOperatorId] = useState('')
  const [detectedOperator, setDetectedOperator] = useState<AirtimeOperator | null>(null)

  const [message, setMessage] = useState('')
  const [isLoadingOperators, setIsLoadingOperators] = useState(false)
  const [isDetecting, setIsDetecting] = useState(false)
  const [isBuying, setIsBuying] = useState(false)

  const [successOpen, setSuccessOpen] = useState(false)
  const [successTitle, setSuccessTitle] = useState('Transaction Successful')
  const [successMessage, setSuccessMessage] = useState('Your airtime purchase was completed successfully.')

  const normalizedPhone = useMemo(() => normalizePhone(phoneNumber), [phoneNumber])

  const didLoadOperators = useRef(false)
  const detectTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const lastDetectedPhoneRef = useRef('')

  const openSuccess = (title: string, msg: string) => {
    setSuccessTitle(title)
    setSuccessMessage(msg)
    setSuccessOpen(true)
  }

  useEffect(() => {
    if (didLoadOperators.current) return
    didLoadOperators.current = true
    loadOperators()
  }, [])

  useEffect(() => {
    if (!isDetectableNigeriaNumber(normalizedPhone)) {
      if (detectTimeoutRef.current) {
        clearTimeout(detectTimeoutRef.current)
      }

      setDetectedOperator(null)
      setSelectedOperatorId('')
      lastDetectedPhoneRef.current = ''
      return
    }

    if (normalizedPhone === lastDetectedPhoneRef.current) {
      return
    }

    if (detectTimeoutRef.current) {
      clearTimeout(detectTimeoutRef.current)
    }

    detectTimeoutRef.current = setTimeout(() => {
      handleDetectOperator(normalizedPhone, true)
    }, 250)

    return () => {
      if (detectTimeoutRef.current) {
        clearTimeout(detectTimeoutRef.current)
      }
    }
  }, [normalizedPhone, operators])

  const loadOperators = async () => {
    try {
      setIsLoadingOperators(true)
      setMessage('')

      const res = await fetch(`${backendUrl}/api/airtime/operators/NG`)
      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Failed to load airtime operators')
      }

      const operatorList = Array.isArray(data) ? data : []
      setOperators(operatorList)

      if (!operatorList.length) {
        setMessage('No airtime operators returned')
      }
    } catch (error: any) {
      setMessage(error.message || 'Failed to load airtime operators')
    } finally {
      setIsLoadingOperators(false)
    }
  }

  const handleDetectOperator = async (phoneOverride?: string, silent = false) => {
    try {
      const phone = phoneOverride || normalizedPhone

      if (!isDetectableNigeriaNumber(phone)) {
        if (!silent) {
          setMessage('Enter a valid Nigerian number')
        }
        return
      }

      if (!operators.length) {
        await loadOperators()
      }

      setIsDetecting(true)

      const res = await fetch(`${backendUrl}/api/airtime/detect-operator`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone,
          countryCode,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Operator detection failed')
      }

      const detectedId = String(data.operatorId || data.id || '')
      const matchedOperator =
        operators.find((operator) => String(operator.operatorId || operator.id) === detectedId) || data

      setDetectedOperator(matchedOperator)
      setSelectedOperatorId(detectedId)
      setMessage(`Detected operator: ${matchedOperator.name}`)
      lastDetectedPhoneRef.current = phone
    } catch {
      setDetectedOperator(null)
      setSelectedOperatorId('')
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

      const numericAmount = Number(amount)

      if (!normalizedPhone || normalizedPhone.length !== 11) {
        setMessage('Enter a valid 11-digit phone number')
        return
      }

      if (!selectedOperatorId) {
        setMessage('Select or detect a network operator')
        return
      }

      if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
        setMessage('Enter a valid airtime amount')
        return
      }

      setIsBuying(true)
      setMessage('')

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

      setMessage(
        `Airtime purchase successful. New balance: ₦${Number(data.balance || 0).toLocaleString()}`
      )

      openSuccess(
        'Airtime Purchase Successful',
        `Your airtime purchase for ${normalizedPhone} was completed successfully.`
      )

      setAmount('')
    } catch (error: any) {
      setMessage(error.message || 'Airtime purchase failed')
    } finally {
      setIsBuying(false)
    }
  }

  const canBuy =
    normalizedPhone.length === 11 &&
    selectedOperatorId !== '' &&
    Number(amount) > 0 &&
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
        <h1 className="text-2xl sm:text-3xl font-bold text-white">Airtime</h1>
        <p className="text-slate-400 mt-1">
          Buy airtime instantly. Network auto-detect runs immediately after the last phone digit is entered.
        </p>
      </div>

      <Card className="bg-slate-900 border-slate-800 text-white">
        <CardHeader>
          <CardTitle>Buy Airtime</CardTitle>
          <CardDescription className="text-slate-400">
            Enter the phone number, let the system detect the operator, then complete purchase.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div>
            <label className="text-sm text-slate-300 block mb-2">Phone Number</label>
            <Input
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="08012345678"
              maxLength={13}
              className="bg-slate-800 border-slate-700 text-white"
            />
            <p className="mt-2 text-xs text-slate-400">
              Enter all 11 digits. Auto-detect starts immediately when the last digit is entered.
            </p>
          </div>

          <Button
            type="button"
            onClick={() => handleDetectOperator()}
            disabled={isDetecting || isLoadingOperators || !isDetectableNigeriaNumber(normalizedPhone)}
            className="w-full bg-slate-700 hover:bg-slate-600"
          >
            {isDetecting ? 'Detecting...' : 'Detect Operator'}
          </Button>

          {detectedOperator ? (
            <div className="rounded-md border border-emerald-700/40 bg-emerald-500/10 p-3 text-sm text-emerald-300">
              Detected network: {detectedOperator.name}
            </div>
          ) : null}

          <div>
            <label className="text-sm text-slate-300 block mb-2">Network</label>
            <select
              value={selectedOperatorId}
              onChange={(e) => {
                setSelectedOperatorId(e.target.value)

                const found = operators.find(
                  (operator) => String(operator.operatorId || operator.id) === e.target.value
                )

                setDetectedOperator(found || null)
              }}
              className="w-full rounded-md bg-slate-800 border border-slate-700 text-white px-3 py-2"
            >
              <option value="">
                {isLoadingOperators ? 'Loading networks...' : 'Choose network'}
              </option>
              {operators.map((operator) => (
                <option
                  key={String(operator.operatorId || operator.id)}
                  value={String(operator.operatorId || operator.id)}
                >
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
            disabled={!canBuy}
            className="w-full bg-blue-600 hover:bg-blue-700"
          >
            {isBuying ? 'Processing...' : `Buy Airtime ${amount ? `₦${amount}` : ''}`}
          </Button>

          {message ? (
            <div className="rounded-md border border-slate-700 bg-slate-800 p-3 text-sm text-slate-300">
              {message}
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}