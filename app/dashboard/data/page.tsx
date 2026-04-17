'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import ServiceBackButton from '@/components/dashboard/service-back-button'
import TransactionSuccessFlash from '@/components/transaction-success-flash'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { createClient } from '@/lib/supabase/client'
import { useServiceStatus } from '@/lib/services/status'

type DataOperator = {
  id?: number
  operatorId?: number
  name: string
  logoUrls?: string[]
  data?: boolean
  bundle?: boolean
}

type DataPlanCategory = 'Daily' | 'Weekly' | 'Monthly' | 'HyNetFlex' | 'Other'

type DataPlan = {
  id: string
  providerAmount: number
  amount: number
  sellingAmount: number
  description: string
  validity?: string | null
  category?: DataPlanCategory | null
}

const PURCHASE_BONUS_AMOUNT = 1
const CATEGORY_ORDER: DataPlanCategory[] = ['Daily', 'Weekly', 'Monthly', 'HyNetFlex', 'Other']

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

function pickOperatorId(operator: DataOperator | null) {
  if (!operator) return ''
  return String(operator.operatorId || operator.id || '')
}

function pickOperatorLogo(operator: DataOperator | null) {
  if (!operator) return ''

  if (Array.isArray(operator.logoUrls) && operator.logoUrls.length > 0) {
    return operator.logoUrls[0]
  }

  const local = LOCAL_OPERATOR_PREFIXES.find(
    (item) => item.name.trim().toLowerCase() === operator.name?.trim().toLowerCase()
  )

  return local?.fallbackLogo || ''
}

function categorizePlan(description: string): DataPlanCategory {
  const text = String(description || '').toLowerCase()

  if (text.includes('hynetflex') || text.includes('hy net flex') || text.includes('hynet flex')) {
    return 'HyNetFlex'
  }

  if (
    text.includes('daily') ||
    text.includes('1 day') ||
    text.includes('2 day') ||
    text.includes('3 day')
  ) {
    return 'Daily'
  }

  if (
    text.includes('weekly') ||
    text.includes('7 day') ||
    text.includes('7 days') ||
    text.includes('14 day') ||
    text.includes('14 days')
  ) {
    return 'Weekly'
  }

  if (
    text.includes('monthly') ||
    text.includes('30 day') ||
    text.includes('30 days') ||
    text.includes('31 day') ||
    text.includes('31 days') ||
    text.includes('1 month') ||
    text.includes('2 months') ||
    text.includes('3 months') ||
    text.includes('6 months') ||
    text.includes('12 months')
  ) {
    return 'Monthly'
  }

  return 'Other'
}

export default function DataPage() {
  const serviceState = useServiceStatus('data')
  const supabase = useMemo(() => createClient(), [])
  const backendUrl = useMemo(() => {
    const rawValue = process.env.NEXT_PUBLIC_BACKEND_URL || ''
    const normalizedValue = rawValue.trim().replace(/\/+$/, '')

    if (!normalizedValue) {
      return ''
    }

    if (/^https?:\/\//i.test(normalizedValue)) {
      return normalizedValue
    }

    return `https://${normalizedValue.replace(/^\/+/, '')}`
  }, [])

  const [phoneNumber, setPhoneNumber] = useState('')
  const [countryCode] = useState('NG')

  const [operators, setOperators] = useState<DataOperator[]>([])
  const [selectedOperatorId, setSelectedOperatorId] = useState('')
  const [detectedOperator, setDetectedOperator] = useState<DataOperator | null>(null)

  const [plans, setPlans] = useState<DataPlan[]>([])
  const [selectedCategory, setSelectedCategory] = useState<DataPlanCategory | ''>('')
  const [selectedPlanId, setSelectedPlanId] = useState('')

  const [message, setMessage] = useState('')
  const [isLoadingOperators, setIsLoadingOperators] = useState(false)
  const [isLoadingPlans, setIsLoadingPlans] = useState(false)
  const [isDetecting, setIsDetecting] = useState(false)
  const [isBuying, setIsBuying] = useState(false)

  const [successOpen, setSuccessOpen] = useState(false)
  const [successTitle, setSuccessTitle] = useState('Transaction Successful')
  const [successMessage, setSuccessMessage] = useState('Your data purchase was completed successfully.')

  const normalizedPhone = useMemo(() => normalizePhone(phoneNumber), [phoneNumber])

  const didLoadOperators = useRef(false)
  const activeDetectRequestRef = useRef(0)
  const lastDetectedPhoneRef = useRef('')

  const selectedPlan = useMemo(() => {
    return plans.find((plan) => plan.id === selectedPlanId) || null
  }, [plans, selectedPlanId])

  const groupedPlans = useMemo(() => {
    const groups: Record<DataPlanCategory, DataPlan[]> = {
      Daily: [],
      Weekly: [],
      Monthly: [],
      HyNetFlex: [],
      Other: [],
    }

    for (const plan of plans) {
      const category = (plan.category || categorizePlan(plan.description)) as DataPlanCategory
      groups[category].push({
        ...plan,
        category,
      })
    }

    for (const category of CATEGORY_ORDER) {
      groups[category].sort((a, b) => Number(a.sellingAmount) - Number(b.sellingAmount))
    }

    return groups
  }, [plans])

  const categoryOptions = useMemo(() => {
    return CATEGORY_ORDER.filter((category) => groupedPlans[category].length > 0)
  }, [groupedPlans])

  const filteredPlans = useMemo(() => {
    if (!selectedCategory) return []
    return groupedPlans[selectedCategory] || []
  }, [groupedPlans, selectedCategory])

  const openSuccess = (title: string, msg: string) => {
    setSuccessTitle(title)
    setSuccessMessage(msg)
    setSuccessOpen(true)
  }

  const syncDetectedOperatorToSelection = (operator: DataOperator | null) => {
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


  const buildBackendUrl = (path: string) => {
    if (!backendUrl) {
      throw new Error('NEXT_PUBLIC_BACKEND_URL is missing in Vercel. Set it to your Railway HTTPS URL.')
    }

    if (!/^https?:\/\//i.test(backendUrl)) {
      throw new Error('NEXT_PUBLIC_BACKEND_URL must start with http:// or https://')
    }

    return `${backendUrl}${path.startsWith('/') ? path : `/${path}`}`
  }

  const loadOperators = async () => {
    try {
      setIsLoadingOperators(true)
      setMessage('')

      const res = await fetch(buildBackendUrl('/api/data/operators/NG'), {
        cache: 'no-store',
      })
      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Failed to load data operators')
      }

      const operatorList = Array.isArray(data) ? data : []
      setOperators(operatorList)

      if (!operatorList.length) {
        setMessage('No data operators returned')
      }
    } catch (error: any) {
      setMessage(error.message || 'Failed to load data operators')
    } finally {
      setIsLoadingOperators(false)
    }
  }

  const loadPlans = async (operatorId: string) => {
    try {
      if (!operatorId) {
        setPlans([])
        setSelectedCategory('')
        setSelectedPlanId('')
        return
      }

      setIsLoadingPlans(true)
      setMessage('')
      setPlans([])
      setSelectedCategory('')
      setSelectedPlanId('')

      const res = await fetch(buildBackendUrl(`/api/data/plans/${operatorId}`), {
        method: 'GET',
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache',
          Pragma: 'no-cache',
        },
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Failed to load data plans')
      }

      let nextPlans: DataPlan[] = []

      if (Array.isArray(data.plans) && data.plans.length > 0) {
        nextPlans = data.plans.map((plan: any) => {
          const description = String(plan.description || 'Data plan')
          return {
            id: String(plan.id || `${plan.providerAmount}-${description}`),
            providerAmount: Number(plan.providerAmount ?? 0),
            amount: Number(plan.amount ?? plan.sellingAmount ?? 0),
            sellingAmount: Number(plan.sellingAmount ?? plan.amount ?? 0),
            description,
            validity: plan.validity || null,
            category: (plan.category as DataPlanCategory | null) || categorizePlan(description),
          }
        })
      }

      setPlans(nextPlans)

      const autoCategories = CATEGORY_ORDER.filter((category) =>
        nextPlans.some((plan) => (plan.category || categorizePlan(plan.description)) === category)
      )

      if (autoCategories.length > 0) {
        setSelectedCategory(autoCategories[0])
      }

      setMessage(
        nextPlans.length
          ? 'Live VTpass packages loaded successfully.'
          : 'No data packages found for this network.'
      )
    } catch (error: any) {
      setMessage(error.message || 'Failed to load data packages')
      setPlans([])
      setSelectedCategory('')
      setSelectedPlanId('')
    } finally {
      setIsLoadingPlans(false)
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
      } as DataOperator
    }

    return null
  }

  const matchLocalOperatorToLoadedList = (localName: string) => {
    return (
      operators.find(
        (operator) => operator.name?.trim().toLowerCase() === localName.trim().toLowerCase()
      ) || null
    )
  }

  const detectOperatorAutomatically = async (phone: string) => {
    if (!isDetectableNigeriaNumber(phone)) {
      syncDetectedOperatorToSelection(null)
      setPlans([])
      setSelectedCategory('')
      setSelectedPlanId('')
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

      const res = await fetch(buildBackendUrl('/api/data/detect-operator'), {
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
          const localOperator = matchLocalOperatorToLoadedList(localGuess.name)
          const localOperatorId = pickOperatorId(localOperator)

          if (localOperatorId) {
            await loadPlans(localOperatorId)
          }

          lastDetectedPhoneRef.current = phone
          return
        }

        throw new Error(data.error || 'Operator detection failed')
      }

      const matchedOperator = matchBackendOperatorToLoadedList(data)

      if (matchedOperator) {
        syncDetectedOperatorToSelection(matchedOperator)
        setMessage(`Operator detected automatically: ${matchedOperator.name}`)

        const detectedId = pickOperatorId(matchedOperator)
        if (detectedId) {
          await loadPlans(detectedId)
        }

        lastDetectedPhoneRef.current = phone
        return
      }

      if (localGuess) {
        const localOperator = matchLocalOperatorToLoadedList(localGuess.name)
        const localOperatorId = pickOperatorId(localOperator)

        if (localOperatorId) {
          await loadPlans(localOperatorId)
        }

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

          const localOperatorId = pickOperatorId(matchedLoadedOperator)
          if (localOperatorId) {
            await loadPlans(localOperatorId)
          }
        } else {
          syncDetectedOperatorToSelection({
            name: localGuess.name,
            logoUrls: [localGuess.fallbackLogo],
          })
          setMessage(`Operator detected automatically: ${localGuess.name}`)
          setPlans([])
          setSelectedCategory('')
          setSelectedPlanId('')
        }

        lastDetectedPhoneRef.current = phone
      } else {
        syncDetectedOperatorToSelection(null)
        setPlans([])
        setSelectedCategory('')
        setSelectedPlanId('')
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
      setPlans([])
      setSelectedCategory('')
      setSelectedPlanId('')
      setMessage('')
      lastDetectedPhoneRef.current = ''
      return
    }

    if (normalizedPhone.length < 11) {
      syncDetectedOperatorToSelection(null)
      setPlans([])
      setSelectedCategory('')
      setSelectedPlanId('')
      setMessage('')
      lastDetectedPhoneRef.current = ''
      return
    }

    if (normalizedPhone.length === 11) {
      void detectOperatorAutomatically(normalizedPhone)
    }
  }, [normalizedPhone])

  useEffect(() => {
    if (!selectedOperatorId) {
      setPlans([])
      setSelectedCategory('')
      setSelectedPlanId('')
      return
    }

    void loadPlans(selectedOperatorId)
  }, [selectedOperatorId])

  useEffect(() => {
    setSelectedPlanId('')
  }, [selectedCategory])

  const handleBuyData = async () => {
    try {
      if (serviceState.isBlocked) {
        setMessage(
          `Data is currently ${
            serviceState.status === 'maintenance' ? 'under maintenance' : 'disabled'
          }. Please contact support for assistance${
            serviceState.reason ? `. Reason: ${serviceState.reason}` : '.'
          }`
        )
        return
      }

      if (!backendUrl) {
        setMessage('Backend URL is missing. Set NEXT_PUBLIC_BACKEND_URL.')
        return
      }

      if (!normalizedPhone || normalizedPhone.length !== 11) {
        setMessage('Enter a valid 11-digit phone number')
        return
      }

      if (!selectedOperatorId) {
        setMessage('Operator not detected yet. Wait a moment or select the network manually.')
        return
      }

      if (!selectedCategory) {
        setMessage('Choose a plan type first')
        return
      }

      if (!selectedPlan) {
        setMessage('Choose a package')
        return
      }

      setIsBuying(true)
      setMessage('')

      const token = await getFreshAccessToken()

      const res = await fetch(buildBackendUrl('/api/data/purchase'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          phone: normalizedPhone,
          countryCode: 'NG',
          operatorId: Number(selectedOperatorId),
          amount: Number(selectedPlan.providerAmount),
          providerAmount: Number(selectedPlan.providerAmount),
          sellingAmount: Number(selectedPlan.sellingAmount),
          planDescription: selectedPlan.description,
          variationCode: selectedPlan.id,
        }),
      })

      const data = await res.json()

      if (res.status === 401) {
        throw new Error('Your session has expired. Please log in again.')
      }

      if (!res.ok || data.success !== true) {
        throw new Error(
          data.error || 'Data is currently unavailable. Please contact support for assistance.'
        )
      }

      const bonusAmount = Number(data.bonusAmount || PURCHASE_BONUS_AMOUNT)
      const chargedAmount = Number(data.chargedAmount ?? selectedPlan.sellingAmount)
      const newBalance = Number(data.balance || 0)

      setMessage(
        `Data purchase successful. Charged: ₦${chargedAmount.toLocaleString()}. ₦${bonusAmount.toFixed(
          2
        )} bonus added. New balance: ₦${newBalance.toLocaleString()}`
      )

      openSuccess(
        'Data Purchase Successful',
        `Your data purchase for ${normalizedPhone} was completed successfully and ₦${bonusAmount.toFixed(
          2
        )} bonus was added to your wallet.`
      )

      setSelectedPlanId('')
    } catch (error: any) {
      setMessage(error.message || 'Data purchase failed')
    } finally {
      setIsBuying(false)
    }
  }

  const canBuy =
    !serviceState.isBlocked &&
    normalizedPhone.length === 11 &&
    selectedOperatorId !== '' &&
    selectedCategory !== '' &&
    selectedPlan !== null &&
    !isBuying

  const operatorLogo = pickOperatorLogo(detectedOperator)

  if (serviceState.loading) {
    return <div className="p-6 text-sm text-slate-400">Loading service...</div>
  }

  if (serviceState.isBlocked) {
    return (
      <div className="space-y-6 p-4 sm:p-6 md:p-8">
        <ServiceBackButton />
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
          <p className="font-semibold">
            Data is currently {serviceState.status === 'maintenance' ? 'under maintenance' : 'disabled'}
          </p>
          <p className="mt-1 text-sm">Please contact support for assistance.</p>
          {serviceState.reason ? (
            <p className="mt-2 text-sm">
              <span className="font-medium">Reason:</span> {serviceState.reason}
            </p>
          ) : null}
        </div>
      </div>
    )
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
        <h1 className="text-2xl font-bold text-white sm:text-3xl">Data</h1>
        <p className="mt-1 text-slate-400">
          Buy data instantly. Operator auto-detect runs the moment the last digit is entered.
        </p>
      </div>

      <Card className="border-slate-800 bg-slate-900 text-white">
        <CardHeader>
          <CardTitle>Buy Data</CardTitle>
          <CardDescription className="text-slate-400">
            Enter the phone number and the network will be detected automatically.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300">
            Buy data and get <span className="font-semibold">₦1 bonus</span> added to your wallet after every successful purchase.
          </div>

          <div>
            <label className="mb-2 block text-sm text-slate-300">Phone Number</label>
            <input
              value={phoneNumber}
              onChange={(e) => {
                const nextValue = e.target.value
                setPhoneNumber(nextValue)

                const nextNormalized = normalizePhone(nextValue)
                if (nextNormalized !== lastDetectedPhoneRef.current) {
                  setDetectedOperator(null)
                  setSelectedOperatorId('')
                  setPlans([])
                  setSelectedCategory('')
                  setSelectedPlanId('')
                }
              }}
              placeholder="08012345678"
              maxLength={14}
              className="w-full rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none"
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
            <label className="mb-2 block text-sm text-slate-300">Network</label>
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
              className="w-full rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-white"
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
            <label className="mb-2 block text-sm text-slate-300">Plan Type</label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value as DataPlanCategory | '')}
              disabled={!selectedOperatorId || isLoadingPlans || categoryOptions.length === 0}
              className="w-full rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-white"
            >
              <option value="">
                {isLoadingPlans ? 'Loading plan types...' : 'Choose plan type'}
              </option>
              {categoryOptions.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm text-slate-300">Package</label>
            <select
              value={selectedPlanId}
              onChange={(e) => setSelectedPlanId(e.target.value)}
              disabled={!selectedCategory || filteredPlans.length === 0}
              className="w-full rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-white"
            >
              <option value="">Choose package</option>
              {filteredPlans.map((plan) => (
                <option key={plan.id} value={plan.id}>
                  {plan.description} - ₦{Number(plan.sellingAmount).toLocaleString()}
                  {plan.validity ? ` (${plan.validity})` : ''}
                </option>
              ))}
            </select>
          </div>

          {selectedPlan ? (
            <div className="rounded-md border border-slate-700 bg-slate-800 p-3 text-sm text-slate-300">
              <div className="flex items-center justify-between gap-4">
                <span className="font-medium">{selectedPlan.description}</span>
                <span className="font-semibold text-emerald-400">
                  ₦{Number(selectedPlan.sellingAmount).toLocaleString()}
                </span>
              </div>
              {selectedPlan.validity ? (
                <div className="mt-2 text-xs text-slate-400">{selectedPlan.validity}</div>
              ) : null}
              {selectedPlan.category ? (
                <div className="mt-2 text-xs text-orange-300">Plan Type: {selectedPlan.category}</div>
              ) : null}
            </div>
          ) : null}

          <Button
            type="button"
            onClick={handleBuyData}
            disabled={!canBuy}
            className="w-full bg-blue-600 hover:bg-blue-700"
          >
            {isBuying
              ? 'Processing...'
              : `Buy Data ${selectedPlan ? `₦${Number(selectedPlan.sellingAmount).toLocaleString()}` : ''}`}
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