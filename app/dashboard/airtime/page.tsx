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

const PURCHASE_BONUS_AMOUNT = 1

const LOCAL_OPERATOR_PREFIXES: Array<{
  key: string
  name: string
  prefixes: string[]
  fallbackLogo: string
}> = [
  {
    key: 'mtn',
    name: 'MTN',
    prefixes: ['0703', '0704', '0706', '0803', '0806', '0810', '0813', '0814', '0816', '0903', '0906', '0913', '0916'],
    fallbackLogo: 'https://upload.wikimedia.org/wikipedia/commons/9/93/New-mtn-logo.jpg',
  },
  {
    key: 'airtel',
    name: 'Airtel',
    prefixes: ['0701', '0708', '0802', '0808', '0812', '0901', '0902', '0904', '0907', '0912'],
    fallbackLogo: 'https://upload.wikimedia.org/wikipedia/commons/9/9f/Airtel_logo.svg',
  },
  {
    key: 'glo',
    name: 'Glo',
    prefixes: ['0705', '0805', '0807', '0811', '0815', '0905', '0915'],
    fallbackLogo:
      'https://upload.wikimedia.org/wikipedia/en/thumb/1/11/Globacom_Limited_logo.svg/512px-Globacom_Limited_logo.svg.png',
  },
  {
    key: '9mobile',
    name: '9mobile',
    prefixes: ['0809', '0817', '0818', '0908', '0909'],
    fallbackLogo:
      'https://upload.wikimedia.org/wikipedia/en/thumb/5/53/9mobile_logo.svg/512px-9mobile_logo.svg.png',
  },
]

function normalizePhone(value: string) {
  const digits = value.replace(/\D/g, '')

  if (digits.startsWith('234')) {
    return `0${digits.slice(3, 13)}`
  }

  if (digits.startsWith('0')) {
    return digits.slice(0, 11)
  }

  return digits.slice(0, 11)
}

function getFourDigitPrefix(phone: string) {
  const normalized = normalizePhone(phone)
  return normalized.slice(0, 4)
}

function isDetectableNigeriaNumber(value: string) {
  const normalized = normalizePhone(value)
  return normalized.length === 11 && normalized.startsWith('0')
}

function findLocalOperatorByPrefix(phone: string) {
  const prefix = getFourDigitPrefix(phone)
  if (prefix.length !== 4) return null
  return LOCAL_OPERATOR_PREFIXES.find((item) => item.prefixes.includes(prefix)) || null
}

function pickOperatorId(operator: AirtimeOperator | null) {
  if (!operator) return ''
  return String(operator.operatorId || operator.id || '')
}

function pickOperatorLogo(operator: AirtimeOperator | null) {
  if (!operator) return ''

  if (Array.isArray(operator.logoUrls) && operator.logoUrls.length > 0) {
    return operator.logoUrls[0]
  }

  const local = LOCAL_OPERATOR_PREFIXES.find(
    (item) => item.name.trim().toLowerCase() === operator.name?.trim().toLowerCase()
  )

  return local?.fallbackLogo || ''
}

export default function AirtimePage() {
  const serviceState = useServiceStatus('airtime')
  const supabase = createClient()
  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || ''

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
  const activeDetectRequestRef = useRef(0)
  const lastDetectedPhoneRef = useRef('')

  const openSuccess = (title: string, msg: string) => {
    setSuccessTitle(title)
    setSuccessMessage(msg)
    setSuccessOpen(true)
  }

  const syncDetectedOperatorToSelection = (operator: AirtimeOperator | null) => {
    setDetectedOperator(operator)
    setSelectedOperatorId(pickOperatorId(operator))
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

  const matchBackendOperatorToLoadedList = (raw: any) => {
    const detectedId = String(raw?.operatorId || raw?.id || '')
    const detectedName = String(raw?.name || '').trim().toLowerCase()

    const matched =
      operators.find((operator) => String(operator.operatorId || operator.id) === detectedId) ||
      operators.find((operator) => operator.name?.trim().toLowerCase() === detectedName) ||
      null

    if (matched) return matched

    if (raw?.name) {
      return {
        id: raw.id,
        operatorId: raw.operatorId,
        name: raw.name,
        logoUrls: raw.logoUrls || [],
      } as AirtimeOperator
    }

    return null
  }

  const matchLocalOperatorToLoadedList = (localName: string) => {
    if (serviceState.loading) {
    return <div className="p-6 text-sm text-slate-400">Loading service...</div>
  }

  if (serviceState.isBlocked) {
    return <ServiceBlocked title="Airtime" status={serviceState.status} reason={serviceState.reason} />
  }

  return (
      operators.find((operator) => operator.name?.trim().toLowerCase() === localName.trim().toLowerCase()) || null
    )
  }

  const detectOperatorAutomatically = async (phone: string) => {
    if (!isDetectableNigeriaNumber(phone)) {
      syncDetectedOperatorToSelection(null)
      setMessage('')
      lastDetectedPhoneRef.current = ''
      return
    }

    if (phone === lastDetectedPhoneRef.current) {
      return
    }

    const requestId = Date.now()
    activeDetectRequestRef.current = requestId
    setIsDetecting(true)

    try {
      if (!operators.length && !isLoadingOperators) {
        await loadOperators()
      }

      const localGuess = findLocalOperatorByPrefix(phone)

      if (localGuess) {
        const matchedLoadedOperator = matchLocalOperatorToLoadedList(localGuess.name)

        if (matchedLoadedOperator) {
          syncDetectedOperatorToSelection(matchedLoadedOperator)
          setMessage(`Operator detected automatically: ${matchedLoadedOperator.name}`)
        } else {
          syncDetectedOperatorToSelection({
            name: localGuess.name,
            logoUrls: [localGuess.fallbackLogo],
          })
          setMessage(`Operator detected automatically: ${localGuess.name}`)
        }
      }

      const res = await fetch(`${backendUrl}/api/airtime/detect-operator`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, countryCode }),
      })

      const data = await res.json()

      if (activeDetectRequestRef.current !== requestId) {
        return
      }

      if (!res.ok) {
        if (localGuess) {
          lastDetectedPhoneRef.current = phone
          return
        }
        throw new Error(data.error || 'Operator detection failed')
      }

      const matchedOperator = matchBackendOperatorToLoadedList(data)

      if (matchedOperator) {
        syncDetectedOperatorToSelection(matchedOperator)
        setMessage(`Operator detected automatically: ${matchedOperator.name}`)
        lastDetectedPhoneRef.current = phone
        return
      }

      if (localGuess) {
        lastDetectedPhoneRef.current = phone
        return
      }

      throw new Error('Operator detection failed')
    } catch {
      const localGuess = findLocalOperatorByPrefix(phone)

      if (localGuess) {
        const matchedLoadedOperator = matchLocalOperatorToLoadedList(localGuess.name)

        if (matchedLoadedOperator) {
          syncDetectedOperatorToSelection(matchedLoadedOperator)
          setMessage(`Operator detected automatically: ${matchedLoadedOperator.name}`)
        } else {
          syncDetectedOperatorToSelection({
            name: localGuess.name,
            logoUrls: [localGuess.fallbackLogo],
          })
          setMessage(`Operator detected automatically: ${localGuess.name}`)
        }

        lastDetectedPhoneRef.current = phone
      } else {
        syncDetectedOperatorToSelection(null)
        setMessage('Auto-detect failed. Select operator manually below.')
      }
    } finally {
      if (activeDetectRequestRef.current === requestId) {
        setIsDetecting(false)
      }
    }
  }

  useEffect(() => {
    if (didLoadOperators.current) return
    didLoadOperators.current = true
    void loadOperators()
  }, [])

  useEffect(() => {
    if (!normalizedPhone) {
      syncDetectedOperatorToSelection(null)
      setMessage('')
      lastDetectedPhoneRef.current = ''
      return
    }

    if (normalizedPhone.length < 11) {
      syncDetectedOperatorToSelection(null)
      setMessage('')
      lastDetectedPhoneRef.current = ''
      return
    }

    if (normalizedPhone.length === 11) {
      void detectOperatorAutomatically(normalizedPhone)
    }
  }, [normalizedPhone])

  const handleBuyAirtime = async () => {
    try {
      if (!backendUrl) {
        setMessage('Backend URL is missing. Set NEXT_PUBLIC_BACKEND_URL.')
        return
      }

      const numericAmount = Number(amount)

      if (!normalizedPhone || normalizedPhone.length !== 11) {
        setMessage('Enter a valid 11-digit phone number')
        return
      }

      if (!selectedOperatorId) {
        setMessage('Operator not detected yet. Wait a moment or select the network manually.')
        return
      }

      if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
        setMessage('Enter a valid airtime amount')
        return
      }

      setIsBuying(true)
      setMessage('')

      const token = await getFreshAccessToken()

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

      if (res.status === 401) {
        throw new Error('Your session has expired. Please log in again.')
      }

      if (!res.ok || data.success !== true) {
        throw new Error(data.error || 'Airtime purchase failed')
      }

      const bonusAmount = Number(data.bonusAmount || PURCHASE_BONUS_AMOUNT)

      setMessage(
        `Airtime purchase successful. ₦${bonusAmount.toFixed(2)} bonus added. New balance: ₦${Number(
          data.balance || 0
        ).toLocaleString()}`
      )

      openSuccess(
        'Airtime Purchase Successful',
        `Your airtime purchase for ${normalizedPhone} was completed successfully and ₦${bonusAmount.toFixed(
          2
        )} bonus was added to your wallet.`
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

  const operatorLogo = pickOperatorLogo(detectedOperator)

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
          Buy airtime instantly with automatic network detection.
        </p>
      </div>

      <Card className="bg-slate-900 border-slate-800 text-white">
        <CardHeader>
          <CardTitle>Buy Airtime</CardTitle>
          <CardDescription className="text-slate-400">
            Enter the phone number and the network will be detected automatically.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300">
            Buy airtime and get <span className="font-semibold">₦1 bonus</span> added to your wallet after every successful purchase.
          </div>

          <div>
            <label className="text-sm text-slate-300 block mb-2">Phone Number</label>
            <Input
              value={phoneNumber}
              onChange={(e) => {
                const nextValue = e.target.value
                setPhoneNumber(nextValue)

                const nextNormalized = normalizePhone(nextValue)
                if (nextNormalized !== lastDetectedPhoneRef.current) {
                  setDetectedOperator(null)
                  setSelectedOperatorId('')
                }
              }}
              placeholder="08012345678"
              maxLength={14}
              className="bg-slate-800 border-slate-700 text-white"
            />
            <p className="mt-2 text-xs text-slate-400">
              Enter all 11 digits. Detection runs automatically on the last digit.
            </p>
          </div>

          <div className="rounded-xl border border-orange-500/30 bg-orange-500/10 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-full border border-orange-400/40 bg-slate-950">
                {operatorLogo ? (
                  <Image
                    src={operatorLogo}
                    alt={detectedOperator?.name || 'Operator logo'}
                    width={48}
                    height={48}
                    className="h-12 w-12 object-contain"
                    unoptimized
                  />
                ) : (
                  <span className="text-xl">📶</span>
                )}
              </div>

              <div className="min-w-0">
                <p className="text-xs uppercase tracking-wide text-orange-300">Operator Detection</p>
                <p className="text-base font-semibold text-orange-400">
                  {isDetecting
                    ? 'Detecting operator...'
                    : detectedOperator?.name
                      ? detectedOperator.name
                      : 'Waiting for full phone number'}
                </p>
                <p className="text-xs text-orange-200/80">
                  {normalizedPhone.length === 11
                    ? 'Detection runs automatically after the last digit.'
                    : 'Type a complete 11-digit Nigerian number to detect the operator.'}
                </p>
              </div>
            </div>
          </div>

          <Button
            type="button"
            onClick={() => void detectOperatorAutomatically(normalizedPhone)}
            disabled={isDetecting || isLoadingOperators || !isDetectableNigeriaNumber(normalizedPhone)}
            className="w-full bg-orange-600 text-white hover:bg-orange-700"
          >
            {isDetecting ? 'Detecting...' : 'Detect Operator Again'}
          </Button>

          <div>
            <label className="text-sm text-slate-300 block mb-2">Network</label>
            <select
              value={selectedOperatorId}
              onChange={(e) => {
                const nextId = e.target.value
                setSelectedOperatorId(nextId)

                const found = operators.find(
                  (operator) => String(operator.operatorId || operator.id) === nextId
                )

                setDetectedOperator(found || null)

                if (found) {
                  setMessage(`Operator selected: ${found.name}`)
                }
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
            <div className="rounded-md border border-orange-500/20 bg-orange-500/10 p-3 text-sm text-orange-300">
              {message}
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}