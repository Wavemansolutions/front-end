'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import ServiceBackButton from '@/components/dashboard/service-back-button'
import TransactionSuccessFlash from '@/components/transaction-success-flash'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { createClient } from '@/lib/supabase/client'

type DataOperator = {
  id?: number
  operatorId?: number
  name: string
  logoUrls?: string[]
  data?: boolean
  bundle?: boolean
  localFixedAmounts?: number[]
  localFixedAmountsDescriptions?: Record<string, string>
}

type DataPlan = {
  id: string
  providerAmount: number
  amount: number
  sellingAmount: number
  description: string
  validity?: string | null
  category?: string | null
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

function normalizeCategoryLabel(value?: string | null) {
  const text = String(value || '').trim()
  if (!text) return 'Other'

  const lowered = text.toLowerCase()

  if (lowered.includes('popular')) return 'Popular'
  if (lowered.includes('daily')) return 'Daily'
  if (lowered.includes('weekly')) return 'Weekly'
  if (lowered.includes('monthly')) return 'Monthly'
  if (lowered.includes('night')) return 'Night'
  if (lowered.includes('social')) return 'Social'
  if (lowered.includes('special')) return 'Special'
  if (lowered.includes('bundle')) return 'Bundle'

  return text.charAt(0).toUpperCase() + text.slice(1)
}

function formatMoney(value: number) {
  return `₦${Number(value || 0).toLocaleString()}`
}

export default function DataPage() {
  const supabase = createClient()

  const rawBackendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || ''
  const backendUrl = rawBackendUrl
    ? rawBackendUrl.startsWith('http://') || rawBackendUrl.startsWith('https://')
      ? rawBackendUrl.replace(/\/+$/, '')
      : `https://${rawBackendUrl.replace(/\/+$/, '')}`
    : ''

  const [phoneNumber, setPhoneNumber] = useState('')
  const [countryCode] = useState('NG')

  const [operators, setOperators] = useState<DataOperator[]>([])
  const [selectedOperatorId, setSelectedOperatorId] = useState('')
  const [detectedOperator, setDetectedOperator] = useState<DataOperator | null>(null)

  const [plans, setPlans] = useState<DataPlan[]>([])
  const [selectedPlanCategory, setSelectedPlanCategory] = useState('')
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
    const groups: Record<string, DataPlan[]> = {}

    for (const plan of plans) {
      const category = normalizeCategoryLabel(plan.category)
      if (!groups[category]) groups[category] = []
      groups[category].push(plan)
    }

    Object.keys(groups).forEach((key) => {
      groups[key] = groups[key].sort((a, b) => Number(a.sellingAmount || 0) - Number(b.sellingAmount || 0))
    })

    return groups
  }, [plans])

  const planCategories = useMemo(() => {
    const preferredOrder = ['Popular', 'Daily', 'Weekly', 'Monthly', 'Night', 'Social', 'Special', 'Bundle', 'Other']
    const existing = Object.keys(groupedPlans)

    return existing.sort((a, b) => {
      const ai = preferredOrder.indexOf(a)
      const bi = preferredOrder.indexOf(b)

      if (ai === -1 && bi === -1) return a.localeCompare(b)
      if (ai === -1) return 1
      if (bi === -1) return -1
      return ai - bi
    })
  }, [groupedPlans])

  const visiblePlans = useMemo(() => {
    if (!selectedPlanCategory) return []
    return groupedPlans[selectedPlanCategory] || []
  }, [groupedPlans, selectedPlanCategory])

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

  const loadOperators = async () => {
    try {
      if (!backendUrl) {
        throw new Error('Cannot reach the backend. Check NEXT_PUBLIC_BACKEND_URL on Vercel and CORS on Railway.')
      }

      setIsLoadingOperators(true)
      setMessage('')

      const res = await fetch(`${backendUrl}/api/data/operators/NG`)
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
        setSelectedPlanId('')
        setSelectedPlanCategory('')
        return
      }

      if (!backendUrl) {
        throw new Error('Cannot reach the backend. Check NEXT_PUBLIC_BACKEND_URL on Vercel and CORS on Railway.')
      }

      setIsLoadingPlans(true)
      setMessage('')
      setPlans([])
      setSelectedPlanId('')
      setSelectedPlanCategory('')

      const res = await fetch(`${backendUrl}/api/data/plans/${operatorId}`)
      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Failed to load data plans')
      }

      let nextPlans: DataPlan[] = []

      if (Array.isArray(data.plans) && data.plans.length > 0) {
        nextPlans = data.plans.map((plan: any) => ({
          id: String(plan.id || `${plan.providerAmount}-${plan.description}`),
          providerAmount: Number(plan.providerAmount ?? 0),
          amount: Number(plan.amount ?? plan.sellingAmount ?? 0),
          sellingAmount: Number(plan.sellingAmount ?? plan.amount ?? 0),
          description: String(plan.description || 'Data plan'),
          validity: plan.validity || null,
          category: plan.category || null,
        }))
      }

      setPlans(nextPlans)

      if (nextPlans.length) {
        const categories = Array.from(new Set(nextPlans.map((plan) => normalizeCategoryLabel(plan.category))))
        const preferredOrder = ['Popular', 'Daily', 'Weekly', 'Monthly', 'Night', 'Social', 'Special', 'Bundle', 'Other']
        const sortedCategories = categories.sort((a, b) => {
          const ai = preferredOrder.indexOf(a)
          const bi = preferredOrder.indexOf(b)

          if (ai === -1 && bi === -1) return a.localeCompare(b)
          if (ai === -1) return 1
          if (bi === -1) return -1
          return ai - bi
        })

        setSelectedPlanCategory(sortedCategories[0] || '')
        setMessage('Data plans loaded successfully.')
      } else {
        setMessage('No data plans found for this network.')
      }
    } catch (error: any) {
      setMessage(error.message || 'Failed to load data plans')
      setPlans([])
      setSelectedPlanId('')
      setSelectedPlanCategory('')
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
    return operators.find((operator) => operator.name?.trim().toLowerCase() === localName.trim().toLowerCase()) || null
  }

  const detectOperatorAutomatically = async (phone: string) => {
    if (!isDetectableNigeriaNumber(phone)) {
      syncDetectedOperatorToSelection(null)
      setPlans([])
      setSelectedPlanId('')
      setSelectedPlanCategory('')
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

      const res = await fetch(`${backendUrl}/api/data/detect-operator`, {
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
          setSelectedPlanId('')
          setSelectedPlanCategory('')
        }

        lastDetectedPhoneRef.current = phone
      } else {
        syncDetectedOperatorToSelection(null)
        setPlans([])
        setSelectedPlanId('')
        setSelectedPlanCategory('')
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
      setSelectedPlanId('')
      setSelectedPlanCategory('')
      setMessage('')
      lastDetectedPhoneRef.current = ''
      return
    }

    if (normalizedPhone.length < 11) {
      syncDetectedOperatorToSelection(null)
      setPlans([])
      setSelectedPlanId('')
      setSelectedPlanCategory('')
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
      setSelectedPlanId('')
      setSelectedPlanCategory('')
      return
    }

    void loadPlans(selectedOperatorId)
  }, [selectedOperatorId])

  useEffect(() => {
    if (!selectedPlanCategory) {
      setSelectedPlanId('')
      return
    }

    const categoryPlans = groupedPlans[selectedPlanCategory] || []
    const stillExists = categoryPlans.some((plan) => plan.id === selectedPlanId)

    if (!stillExists) {
      setSelectedPlanId('')
    }
  }, [selectedPlanCategory, groupedPlans, selectedPlanId])

  const handleBuyData = async () => {
    try {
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

      if (!selectedPlan) {
        setMessage('Choose a data plan package')
        return
      }

      setIsBuying(true)
      setMessage('')

      const token = await getFreshAccessToken()

      const res = await fetch(`${backendUrl}/api/data/purchase`, {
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
        }),
      })

      const data = await res.json()

      if (res.status === 401) {
        throw new Error('Your session has expired. Please log in again.')
      }

      if (!res.ok || data.success !== true) {
        throw new Error(data.error || 'Data purchase failed')
      }

      const bonusAmount = Number(data.bonusAmount || PURCHASE_BONUS_AMOUNT)

      setMessage(
        `Data purchase successful. Charged: ${formatMoney(
          Number(data.chargedAmount ?? selectedPlan.sellingAmount)
        )}. ${formatMoney(bonusAmount)} bonus added. New balance: ${formatMoney(Number(data.balance || 0))}`
      )

      openSuccess(
        'Data Purchase Successful',
        `Your data purchase for ${normalizedPhone} was completed successfully and ${formatMoney(
          bonusAmount
        )} bonus was added to your wallet.`
      )
    } catch (error: any) {
      setMessage(error.message || 'Data purchase failed')
    } finally {
      setIsBuying(false)
    }
  }

  const canBuy =
    normalizedPhone.length === 11 &&
    selectedOperatorId !== '' &&
    selectedPlan !== null &&
    !isBuying

  const operatorLogo = pickOperatorLogo(detectedOperator)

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
          Choose network, choose plan type, then select any package under that dropdown.
        </p>
      </div>

      <Card className="border-slate-800 bg-slate-900 text-white">
        <CardHeader>
          <CardTitle>Buy Data</CardTitle>
          <CardDescription className="text-slate-400">
            Enter phone number, detect network, select plan category, then pick the exact package.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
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
                  setSelectedPlanId('')
                  setSelectedPlanCategory('')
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
                setSelectedPlanId('')
                setSelectedPlanCategory('')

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
              value={selectedPlanCategory}
              onChange={(e) => {
                setSelectedPlanCategory(e.target.value)
                setSelectedPlanId('')
              }}
              disabled={!selectedOperatorId || isLoadingPlans || planCategories.length === 0}
              className="w-full rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-white"
            >
              <option value="">
                {isLoadingPlans
                  ? 'Loading plan types...'
                  : !selectedOperatorId
                    ? 'Choose network first'
                    : planCategories.length === 0
                      ? 'No plan types available'
                      : 'Choose plan type'}
              </option>

              {planCategories.map((category) => (
                <option key={category} value={category}>
                  {category} ({groupedPlans[category]?.length || 0})
                </option>
              ))}
            </select>
          </div>

          {selectedPlanCategory ? (
            <div className="space-y-3">
              <div className="rounded-lg border border-blue-500/20 bg-blue-500/10 p-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-wide text-blue-300">Selected Plan Type</p>
                    <p className="text-base font-semibold text-blue-100">{selectedPlanCategory}</p>
                  </div>
                  <div className="rounded-full bg-blue-600/20 px-3 py-1 text-xs text-blue-200">
                    {visiblePlans.length} package{visiblePlans.length === 1 ? '' : 's'}
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm text-slate-300">
                  Packages Under {selectedPlanCategory}
                </label>

                {visiblePlans.length === 0 ? (
                  <div className="rounded-md border border-slate-700 bg-slate-800 p-4 text-sm text-slate-400">
                    No package found under this plan type.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {visiblePlans.map((plan) => {
                      const isActive = selectedPlanId === plan.id

                      return (
                        <button
                          key={plan.id}
                          type="button"
                          onClick={() => setSelectedPlanId(plan.id)}
                          className={`rounded-xl border p-4 text-left transition ${
                            isActive
                              ? 'border-emerald-500 bg-emerald-500/10 shadow-[0_0_0_1px_rgba(16,185,129,0.25)]'
                              : 'border-slate-700 bg-slate-800 hover:border-slate-500'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="font-semibold text-white">{plan.description}</p>
                              {plan.validity ? (
                                <p className="mt-1 text-xs text-slate-400">{plan.validity}</p>
                              ) : null}
                            </div>

                            <div className="shrink-0 rounded-lg bg-slate-900 px-3 py-1 text-sm font-semibold text-emerald-400">
                              {formatMoney(plan.sellingAmount)}
                            </div>
                          </div>

                          <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
                            <span>Provider: {formatMoney(plan.providerAmount)}</span>
                            <span>{isActive ? 'Selected' : 'Tap to select'}</span>
                          </div>
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : null}

          {selectedPlan ? (
            <div className="rounded-md border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-slate-200">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-wide text-emerald-300">Selected Package</p>
                  <p className="font-medium text-white">{selectedPlan.description}</p>
                  {selectedPlan.validity ? (
                    <p className="mt-1 text-xs text-slate-300">{selectedPlan.validity}</p>
                  ) : null}
                </div>

                <div className="text-right">
                  <p className="text-xs text-emerald-300">Price</p>
                  <p className="text-lg font-bold text-emerald-400">
                    {formatMoney(selectedPlan.sellingAmount)}
                  </p>
                </div>
              </div>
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
              : `Buy Data ${selectedPlan ? formatMoney(selectedPlan.sellingAmount) : ''}`}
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