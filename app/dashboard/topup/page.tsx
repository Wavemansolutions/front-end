'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import TransactionSuccessFlash from '@/components/transaction-success-flash'
import { createClient } from '@/lib/supabase/client'

type TopupType = 'airtime' | 'data' | 'electricity' | 'cable'

interface ReloadlyOperator {
  id: number
  operatorId: number
  name: string
  bundle: boolean
  data: boolean
  localMinAmount: number | null
  localMaxAmount: number | null
  localFixedAmounts?: number[]
  localFixedAmountsDescriptions?: Record<string, string>
}

interface DataPlan {
  amount: number
  description: string
}

interface ElectricityProvider {
  id?: string | number
  providerId?: string | number
  identifier?: string
  name: string
}

interface CableProvider {
  id?: string | number
  providerId?: string | number
  identifier?: string
  name: string
}

interface CablePlan {
  id?: string | number
  planId?: string | number
  code?: string
  name: string
  amount: number
}

function normalizePhone(value: string) {
  const digits = value.replace(/\D/g, '')
  if (digits.startsWith('234')) return digits
  if (digits.startsWith('0')) return `234${digits.slice(1)}`
  return digits
}

function isDetectableNigeriaNumber(value: string) {
  const normalized = normalizePhone(value)
  return normalized.length === 13 && normalized.startsWith('234')
}

function getStoredToken() {
  if (typeof window === 'undefined') return null

  return (
    localStorage.getItem('telecom_token') ||
    localStorage.getItem('token') ||
    sessionStorage.getItem('telecom_token') ||
    sessionStorage.getItem('token') ||
    null
  )
}

export default function TopupPage() {
  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL

  const [activeService, setActiveService] = useState<TopupType>('airtime')

  const [showSuccessFlash, setShowSuccessFlash] = useState(false)
  const [successTitle, setSuccessTitle] = useState('Payment Successful')
  const [successSubtitle, setSuccessSubtitle] = useState('Your transaction was completed successfully.')

  const [phoneNumber, setPhoneNumber] = useState('')

  // airtime
  const [airtimeAmount, setAirtimeAmount] = useState('')
  const [airtimeOperators, setAirtimeOperators] = useState<ReloadlyOperator[]>([])
  const [selectedAirtimeOperatorId, setSelectedAirtimeOperatorId] = useState<string>('')
  const [detectedAirtimeOperator, setDetectedAirtimeOperator] = useState<ReloadlyOperator | null>(null)
  const [isDetectingAirtime, setIsDetectingAirtime] = useState(false)
  const [isLoadingAirtimeOperators, setIsLoadingAirtimeOperators] = useState(false)
  const [isBuyingAirtime, setIsBuyingAirtime] = useState(false)
  const [airtimeMessage, setAirtimeMessage] = useState('')

  // data
  const [dataOperators, setDataOperators] = useState<ReloadlyOperator[]>([])
  const [selectedDataOperatorId, setSelectedDataOperatorId] = useState<string>('')
  const [detectedDataOperator, setDetectedDataOperator] = useState<ReloadlyOperator | null>(null)
  const [isDetectingData, setIsDetectingData] = useState(false)
  const [isLoadingDataOperators, setIsLoadingDataOperators] = useState(false)
  const [isLoadingDataPlans, setIsLoadingDataPlans] = useState(false)
  const [isBuyingData, setIsBuyingData] = useState(false)
  const [dataPlans, setDataPlans] = useState<DataPlan[]>([])
  const [selectedDataPlanAmount, setSelectedDataPlanAmount] = useState<string>('')
  const [dataMessage, setDataMessage] = useState('')

  // electricity
  const [electricityProviders, setElectricityProviders] = useState<ElectricityProvider[]>([])
  const [selectedElectricityProvider, setSelectedElectricityProvider] = useState('')
  const [meterNumber, setMeterNumber] = useState('')
  const [meterType, setMeterType] = useState<'prepaid' | 'postpaid'>('prepaid')
  const [electricityPhone, setElectricityPhone] = useState('')
  const [electricityAmount, setElectricityAmount] = useState('')
  const [electricityCustomerName, setElectricityCustomerName] = useState('')
  const [isLoadingElectricityProviders, setIsLoadingElectricityProviders] = useState(false)
  const [isVerifyingElectricity, setIsVerifyingElectricity] = useState(false)
  const [isBuyingElectricity, setIsBuyingElectricity] = useState(false)
  const [electricityMessage, setElectricityMessage] = useState('')

  // cable
  const [cableProviders, setCableProviders] = useState<CableProvider[]>([])
  const [selectedCableProvider, setSelectedCableProvider] = useState('')
  const [cablePlans, setCablePlans] = useState<CablePlan[]>([])
  const [selectedCablePlan, setSelectedCablePlan] = useState('')
  const [smartcardNumber, setSmartcardNumber] = useState('')
  const [cableCustomerName, setCableCustomerName] = useState('')
  const [isLoadingCableProviders, setIsLoadingCableProviders] = useState(false)
  const [isLoadingCablePlans, setIsLoadingCablePlans] = useState(false)
  const [isVerifyingCable, setIsVerifyingCable] = useState(false)
  const [isBuyingCable, setIsBuyingCable] = useState(false)
  const [cableMessage, setCableMessage] = useState('')

  const airtimeDetectTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const dataDetectTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const lastDetectedAirtimePhoneRef = useRef('')
  const lastDetectedDataPhoneRef = useRef('')

  const visibleAirtimeOperators = useMemo(() => {
    return airtimeOperators.filter((op) => op.bundle === false && op.data === false)
  }, [airtimeOperators])

  useEffect(() => {
    if (activeService === 'airtime') {
      loadAirtimeOperators()
    }
    if (activeService === 'data') {
      loadDataOperators()
    }
    if (activeService === 'electricity') {
      loadElectricityProviders()
    }
    if (activeService === 'cable') {
      loadCableProviders()
    }
  }, [activeService])

  useEffect(() => {
    if (activeService !== 'airtime') return
    const normalized = normalizePhone(phoneNumber)
    if (!isDetectableNigeriaNumber(normalized)) {
      setDetectedAirtimeOperator(null)
      return
    }
    if (normalized === lastDetectedAirtimePhoneRef.current) return

    if (airtimeDetectTimeoutRef.current) clearTimeout(airtimeDetectTimeoutRef.current)
    airtimeDetectTimeoutRef.current = setTimeout(() => {
      handleDetectAirtimeOperator(normalized)
    }, 500)

    return () => {
      if (airtimeDetectTimeoutRef.current) clearTimeout(airtimeDetectTimeoutRef.current)
    }
  }, [phoneNumber, activeService])

  useEffect(() => {
    if (activeService !== 'data') return
    const normalized = normalizePhone(phoneNumber)
    if (!isDetectableNigeriaNumber(normalized)) {
      setDetectedDataOperator(null)
      return
    }
    if (normalized === lastDetectedDataPhoneRef.current) return

    if (dataDetectTimeoutRef.current) clearTimeout(dataDetectTimeoutRef.current)
    dataDetectTimeoutRef.current = setTimeout(() => {
      handleDetectDataOperator(normalized)
    }, 500)

    return () => {
      if (dataDetectTimeoutRef.current) clearTimeout(dataDetectTimeoutRef.current)
    }
  }, [phoneNumber, activeService])

  useEffect(() => {
    if (!selectedDataOperatorId) {
      setDataPlans([])
      setSelectedDataPlanAmount('')
      return
    }
    loadDataPlans(selectedDataOperatorId)
  }, [selectedDataOperatorId])

  useEffect(() => {
    if (!selectedCableProvider) {
      setCablePlans([])
      setSelectedCablePlan('')
      return
    }
    loadCablePlans(selectedCableProvider)
  }, [selectedCableProvider])

  const openSuccess = (title: string, subtitle: string) => {
    setSuccessTitle(title)
    setSuccessSubtitle(subtitle)
    setShowSuccessFlash(true)
  }

  // airtime
  const loadAirtimeOperators = async () => {
    try {
      setIsLoadingAirtimeOperators(true)
      const res = await fetch(`${backendUrl}/api/airtime/operators/NG`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to load airtime operators')
      setAirtimeOperators(Array.isArray(data) ? data : [])
    } catch (error: any) {
      setAirtimeMessage(error.message || 'Failed to load airtime operators')
    } finally {
      setIsLoadingAirtimeOperators(false)
    }
  }

  const handleDetectAirtimeOperator = async (phoneOverride?: string) => {
    try {
      const normalizedPhone = phoneOverride || normalizePhone(phoneNumber)
      if (!isDetectableNigeriaNumber(normalizedPhone)) return

      setIsDetectingAirtime(true)
      const res = await fetch(`${backendUrl}/api/airtime/detect-operator`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: normalizedPhone,
          countryCode: 'NG',
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Operator detection failed')

      setDetectedAirtimeOperator(data)
      setSelectedAirtimeOperatorId(String(data.operatorId || data.id))
      setAirtimeMessage(`Detected operator: ${data.name}`)
      lastDetectedAirtimePhoneRef.current = normalizedPhone
    } catch {
      setAirtimeMessage('Auto-detect failed. Select operator manually below.')
    } finally {
      setIsDetectingAirtime(false)
    }
  }

  const handleBuyAirtime = async () => {
    try {
      const token = getStoredToken()
      if (!token) {
        setAirtimeMessage('You are not logged in. Please log in again.')
        return
      }

      const normalizedPhone = normalizePhone(phoneNumber)
      if (!normalizedPhone || !airtimeAmount || !selectedAirtimeOperatorId) {
        setAirtimeMessage('Fill phone number, amount, and select operator')
        return
      }

      setIsBuyingAirtime(true)

      const res = await fetch(`${backendUrl}/api/airtime/purchase`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          phone: normalizedPhone,
          countryCode: 'NG',
          operatorId: Number(selectedAirtimeOperatorId),
          amount: Number(airtimeAmount),
        }),
      })

      const data = await res.json()
      if (!res.ok || data.success !== true) {
        throw new Error(data.error || 'Airtime purchase failed')
      }

      setAirtimeMessage(`Airtime purchase successful. New balance: ₦${data.balance}`)
      openSuccess('Airtime Successful', 'Your airtime order was completed successfully.')
    } catch (error: any) {
      setAirtimeMessage(error.message || 'Airtime purchase failed')
    } finally {
      setIsBuyingAirtime(false)
    }
  }

  // data
  const loadDataOperators = async () => {
    try {
      setIsLoadingDataOperators(true)
      const res = await fetch(`${backendUrl}/api/data/operators/NG`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to load data operators')
      setDataOperators(Array.isArray(data) ? data : [])
    } catch (error: any) {
      setDataMessage(error.message || 'Failed to load data operators')
    } finally {
      setIsLoadingDataOperators(false)
    }
  }

  const handleDetectDataOperator = async (phoneOverride?: string) => {
    try {
      const normalizedPhone = phoneOverride || normalizePhone(phoneNumber)
      if (!isDetectableNigeriaNumber(normalizedPhone)) return

      setIsDetectingData(true)
      const res = await fetch(`${backendUrl}/api/data/detect-operator`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: normalizedPhone,
          countryCode: 'NG',
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Data operator detection failed')

      setDetectedDataOperator(data)
      setSelectedDataOperatorId(String(data.operatorId || data.id))
      setDataMessage(`Detected data network: ${data.name}`)
      lastDetectedDataPhoneRef.current = normalizedPhone
    } catch {
      setDataMessage('Auto-detect failed. Select data network manually below.')
    } finally {
      setIsDetectingData(false)
    }
  }

  const loadDataPlans = async (operatorId: string) => {
    try {
      setIsLoadingDataPlans(true)
      setDataPlans([])
      setSelectedDataPlanAmount('')

      const res = await fetch(`${backendUrl}/api/data/plans/${operatorId}`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to load data plans')

      const fixedAmounts: number[] = Array.isArray(data.localFixedAmounts) ? data.localFixedAmounts : []
      const fixedDescriptions: Record<string, string> = data.localFixedAmountsDescriptions || {}

      const plans: DataPlan[] = fixedAmounts.map((value) => ({
        amount: Number(value),
        description:
          fixedDescriptions[String(value)] ||
          fixedDescriptions[`${Number(value).toFixed(2)}`] ||
          `₦${value} plan`,
      }))

      setDataPlans(plans)
      setDataMessage(plans.length ? 'Data plans loaded' : 'No data plans found')
    } catch (error: any) {
      setDataMessage(error.message || 'Failed to load data plans')
    } finally {
      setIsLoadingDataPlans(false)
    }
  }

  const handleBuyData = async () => {
    try {
      const token = getStoredToken()
      if (!token) {
        setDataMessage('You are not logged in. Please log in again.')
        return
      }

      const normalizedPhone = normalizePhone(phoneNumber)
      if (!normalizedPhone || !selectedDataOperatorId || !selectedDataPlanAmount) {
        setDataMessage('Fill phone number, select network, and choose a data plan')
        return
      }

      setIsBuyingData(true)

      const res = await fetch(`${backendUrl}/api/data/purchase`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          phone: normalizedPhone,
          countryCode: 'NG',
          operatorId: Number(selectedDataOperatorId),
          amount: Number(selectedDataPlanAmount),
        }),
      })

      const data = await res.json()
      if (!res.ok || data.success !== true) {
        throw new Error(data.error || 'Data purchase failed')
      }

      setDataMessage(`Data purchase successful. New balance: ₦${data.balance}`)
      openSuccess('Data Purchase Successful', 'Your data order was completed successfully.')
    } catch (error: any) {
      setDataMessage(error.message || 'Data purchase failed')
    } finally {
      setIsBuyingData(false)
    }
  }

  // electricity
  const loadElectricityProviders = async () => {
    try {
      setIsLoadingElectricityProviders(true)
      const res = await fetch(`${backendUrl}/api/electricity/providers/NG`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to load electricity providers')
      setElectricityProviders(Array.isArray(data) ? data : [])
    } catch (error: any) {
      setElectricityMessage(error.message || 'Failed to load electricity providers')
    } finally {
      setIsLoadingElectricityProviders(false)
    }
  }

  const handleVerifyElectricity = async () => {
    try {
      if (!selectedElectricityProvider || !meterNumber) {
        setElectricityMessage('Select provider and enter meter number')
        return
      }

      setIsVerifyingElectricity(true)
      const res = await fetch(`${backendUrl}/api/electricity/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          providerId: selectedElectricityProvider,
          meterNumber,
          meterType,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Meter verification failed')

      setElectricityCustomerName(
        data.customerName || data.name || data.customer || 'Customer verified'
      )
      setElectricityMessage('Meter verified successfully')
    } catch (error: any) {
      setElectricityCustomerName('')
      setElectricityMessage(error.message || 'Meter verification failed')
    } finally {
      setIsVerifyingElectricity(false)
    }
  }

  const handleBuyElectricity = async () => {
    try {
      const token = getStoredToken()
      if (!token) {
        setElectricityMessage('You are not logged in. Please log in again.')
        return
      }

      if (!selectedElectricityProvider || !meterNumber || !electricityAmount || !electricityPhone) {
        setElectricityMessage('Fill provider, meter number, phone, and amount')
        return
      }

      setIsBuyingElectricity(true)
      const res = await fetch(`${backendUrl}/api/electricity/purchase`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          providerId: selectedElectricityProvider,
          meterNumber,
          meterType,
          phone: normalizePhone(electricityPhone),
          amount: Number(electricityAmount),
        }),
      })
      const data = await res.json()
      if (!res.ok || data.success !== true) {
        throw new Error(data.error || 'Electricity purchase failed')
      }

      setElectricityMessage(`Electricity purchase successful. New balance: ₦${data.balance}`)
      openSuccess('Electricity Successful', 'Your electricity order was completed successfully.')
    } catch (error: any) {
      setElectricityMessage(error.message || 'Electricity purchase failed')
    } finally {
      setIsBuyingElectricity(false)
    }
  }

  // cable
  const loadCableProviders = async () => {
    try {
      setIsLoadingCableProviders(true)
      const res = await fetch(`${backendUrl}/api/cable/providers/NG`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to load cable providers')
      setCableProviders(Array.isArray(data) ? data : [])
    } catch (error: any) {
      setCableMessage(error.message || 'Failed to load cable providers')
    } finally {
      setIsLoadingCableProviders(false)
    }
  }

  const loadCablePlans = async (providerId: string) => {
    try {
      setIsLoadingCablePlans(true)
      setCablePlans([])
      setSelectedCablePlan('')

      const res = await fetch(`${backendUrl}/api/cable/plans/${providerId}`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to load cable plans')

      const plans = Array.isArray(data) ? data : data.plans || []
      setCablePlans(plans)
      setCableMessage(plans.length ? 'Cable plans loaded' : 'No cable plans found')
    } catch (error: any) {
      setCableMessage(error.message || 'Failed to load cable plans')
    } finally {
      setIsLoadingCablePlans(false)
    }
  }

  const handleVerifyCable = async () => {
    try {
      if (!selectedCableProvider || !smartcardNumber) {
        setCableMessage('Select provider and enter smartcard number')
        return
      }

      setIsVerifyingCable(true)
      const res = await fetch(`${backendUrl}/api/cable/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          providerId: selectedCableProvider,
          smartcardNumber,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Cable verification failed')

      setCableCustomerName(data.customerName || data.name || 'Customer verified')
      setCableMessage('Subscriber verified successfully')
    } catch (error: any) {
      setCableCustomerName('')
      setCableMessage(error.message || 'Cable verification failed')
    } finally {
      setIsVerifyingCable(false)
    }
  }

  const handleBuyCable = async () => {
    try {
      const token = getStoredToken()
      if (!token) {
        setCableMessage('You are not logged in. Please log in again.')
        return
      }

      if (!selectedCableProvider || !smartcardNumber || !selectedCablePlan) {
        setCableMessage('Fill provider, smartcard number, and plan')
        return
      }

      setIsBuyingCable(true)
      const res = await fetch(`${backendUrl}/api/cable/purchase`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          providerId: selectedCableProvider,
          smartcardNumber,
          planId: selectedCablePlan,
        }),
      })
      const data = await res.json()
      if (!res.ok || data.success !== true) {
        throw new Error(data.error || 'Cable purchase failed')
      }

      setCableMessage(`Cable subscription successful. New balance: ₦${data.balance}`)
      openSuccess('Cable Successful', 'Your cable subscription was completed successfully.')
    } catch (error: any) {
      setCableMessage(error.message || 'Cable purchase failed')
    } finally {
      setIsBuyingCable(false)
    }
  }

  const canBuyAirtime =
    normalizePhone(phoneNumber).length >= 11 &&
    Number(airtimeAmount) > 0 &&
    selectedAirtimeOperatorId !== ''

  const canBuyData =
    normalizePhone(phoneNumber).length >= 11 &&
    selectedDataOperatorId !== '' &&
    selectedDataPlanAmount !== ''

  const canBuyElectricity =
    selectedElectricityProvider !== '' &&
    meterNumber.trim() !== '' &&
    electricityPhone.trim() !== '' &&
    Number(electricityAmount) > 0

  const canBuyCable =
    selectedCableProvider !== '' &&
    smartcardNumber.trim() !== '' &&
    selectedCablePlan !== ''

  return (
    <div className="p-8 space-y-8">
      <TransactionSuccessFlash
        open={showSuccessFlash}
        title={successTitle}
        subtitle={successSubtitle}
        onClose={() => setShowSuccessFlash(false)}
      />

      <div>
        <h1 className="text-4xl font-bold text-white mb-2">Topup Services</h1>
        <p className="text-slate-400">Purchase airtime, data, electricity and cable with your wallet</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {(['airtime', 'data', 'electricity', 'cable'] as TopupType[]).map((key) => (
          <button
            key={key}
            onClick={() => setActiveService(key)}
            className={`p-4 rounded-lg border-2 transition-all text-left ${
              activeService === key
                ? 'bg-blue-600/20 border-blue-500'
                : 'bg-slate-800 border-slate-700 hover:border-slate-600'
            }`}
          >
            <h3 className="font-bold text-white capitalize">{key}</h3>
          </button>
        ))}
      </div>

      {activeService === 'airtime' && (
        <Card className="bg-slate-800 border-slate-700">
          <CardHeader>
            <CardTitle className="text-white">Airtime Topup</CardTitle>
            <CardDescription className="text-slate-400">
              Auto-detect runs when your number is complete
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <Input
              type="text"
              placeholder="08031234567 or 2348031234567"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              className="bg-slate-700 border-slate-600 text-white"
            />

            <div className="flex gap-3">
              <Button
                onClick={() => handleDetectAirtimeOperator()}
                disabled={!phoneNumber || isDetectingAirtime}
                className="bg-slate-700 hover:bg-slate-600 text-white"
              >
                {isDetectingAirtime ? 'Detecting...' : 'Detect Operator'}
              </Button>
              <Button
                onClick={loadAirtimeOperators}
                disabled={isLoadingAirtimeOperators}
                className="bg-slate-700 hover:bg-slate-600 text-white"
              >
                {isLoadingAirtimeOperators ? 'Loading...' : 'Reload Operators'}
              </Button>
            </div>

            {detectedAirtimeOperator && (
              <div className="p-3 rounded bg-green-600/10 border border-green-600/30 text-green-300">
                Detected: {detectedAirtimeOperator.name}
              </div>
            )}

            <select
              value={selectedAirtimeOperatorId}
              onChange={(e) => setSelectedAirtimeOperatorId(e.target.value)}
              className="w-full rounded-md bg-slate-700 border border-slate-600 text-white px-3 py-2"
            >
              <option value="">Choose operator</option>
              {visibleAirtimeOperators.map((op) => (
                <option key={op.operatorId} value={String(op.operatorId)}>
                  {op.name}
                </option>
              ))}
            </select>

            <Input
              type="number"
              placeholder="100"
              value={airtimeAmount}
              onChange={(e) => setAirtimeAmount(e.target.value)}
              className="bg-slate-700 border-slate-600 text-white"
            />

            {airtimeMessage && (
              <div className="p-3 rounded bg-slate-700 text-slate-200 border border-slate-600">
                {airtimeMessage}
              </div>
            )}

            <Button
              onClick={handleBuyAirtime}
              disabled={!canBuyAirtime || isBuyingAirtime}
              className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white font-semibold py-6"
            >
              {isBuyingAirtime ? 'Processing...' : `Buy Airtime ₦${airtimeAmount || '0'}`}
            </Button>
          </CardContent>
        </Card>
      )}

      {activeService === 'data' && (
        <Card className="bg-slate-800 border-slate-700">
          <CardHeader>
            <CardTitle className="text-white">Buy Data</CardTitle>
            <CardDescription className="text-slate-400">
              Auto-detect runs when your number is complete
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <Input
              type="text"
              placeholder="08031234567 or 2348031234567"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              className="bg-slate-700 border-slate-600 text-white"
            />

            <div className="flex gap-3">
              <Button
                onClick={() => handleDetectDataOperator()}
                disabled={!phoneNumber || isDetectingData}
                className="bg-slate-700 hover:bg-slate-600 text-white"
              >
                {isDetectingData ? 'Detecting...' : 'Detect Data Network'}
              </Button>
              <Button
                onClick={loadDataOperators}
                disabled={isLoadingDataOperators}
                className="bg-slate-700 hover:bg-slate-600 text-white"
              >
                {isLoadingDataOperators ? 'Loading...' : 'Reload Networks'}
              </Button>
            </div>

            {detectedDataOperator && (
              <div className="p-3 rounded bg-green-600/10 border border-green-600/30 text-green-300">
                Detected: {detectedDataOperator.name}
              </div>
            )}

            <select
              value={selectedDataOperatorId}
              onChange={(e) => setSelectedDataOperatorId(e.target.value)}
              className="w-full rounded-md bg-slate-700 border border-slate-600 text-white px-3 py-2"
            >
              <option value="">Choose data network</option>
              {dataOperators.map((op) => (
                <option key={op.operatorId} value={String(op.operatorId)}>
                  {op.name}
                </option>
              ))}
            </select>

            <select
              value={selectedDataPlanAmount}
              onChange={(e) => setSelectedDataPlanAmount(e.target.value)}
              className="w-full rounded-md bg-slate-700 border border-slate-600 text-white px-3 py-2"
              disabled={!selectedDataOperatorId || isLoadingDataPlans}
            >
              <option value="">
                {isLoadingDataPlans ? 'Loading plans...' : 'Choose data plan'}
              </option>
              {dataPlans.map((plan) => (
                <option key={`${plan.amount}-${plan.description}`} value={String(plan.amount)}>
                  ₦{plan.amount} - {plan.description}
                </option>
              ))}
            </select>

            {dataMessage && (
              <div className="p-3 rounded bg-slate-700 text-slate-200 border border-slate-600">
                {dataMessage}
              </div>
            )}

            <Button
              onClick={handleBuyData}
              disabled={!canBuyData || isBuyingData}
              className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white font-semibold py-6"
            >
              {isBuyingData ? 'Processing...' : `Buy Data ${selectedDataPlanAmount ? `₦${selectedDataPlanAmount}` : ''}`}
            </Button>
          </CardContent>
        </Card>
      )}

      {activeService === 'electricity' && (
        <Card className="bg-slate-800 border-slate-700">
          <CardHeader>
            <CardTitle className="text-white">Electricity</CardTitle>
            <CardDescription className="text-slate-400">
              Verify meter before purchase
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex gap-3">
              <Button
                onClick={loadElectricityProviders}
                disabled={isLoadingElectricityProviders}
                className="bg-slate-700 hover:bg-slate-600 text-white"
              >
                {isLoadingElectricityProviders ? 'Loading...' : 'Reload Providers'}
              </Button>
            </div>

            <select
              value={selectedElectricityProvider}
              onChange={(e) => setSelectedElectricityProvider(e.target.value)}
              className="w-full rounded-md bg-slate-700 border border-slate-600 text-white px-3 py-2"
            >
              <option value="">Choose electricity provider</option>
              {electricityProviders.map((provider, index) => (
                <option
                  key={`${provider.providerId || provider.identifier || provider.id || index}`}
                  value={String(provider.providerId || provider.identifier || provider.id || '')}
                >
                  {provider.name}
                </option>
              ))}
            </select>

            <Input
              type="text"
              placeholder="Meter Number"
              value={meterNumber}
              onChange={(e) => setMeterNumber(e.target.value)}
              className="bg-slate-700 border-slate-600 text-white"
            />

            <select
              value={meterType}
              onChange={(e) => setMeterType(e.target.value as 'prepaid' | 'postpaid')}
              className="w-full rounded-md bg-slate-700 border border-slate-600 text-white px-3 py-2"
            >
              <option value="prepaid">Prepaid</option>
              <option value="postpaid">Postpaid</option>
            </select>

            <Input
              type="text"
              placeholder="Phone Number"
              value={electricityPhone}
              onChange={(e) => setElectricityPhone(e.target.value)}
              className="bg-slate-700 border-slate-600 text-white"
            />

            <Input
              type="number"
              placeholder="Amount"
              value={electricityAmount}
              onChange={(e) => setElectricityAmount(e.target.value)}
              className="bg-slate-700 border-slate-600 text-white"
            />

            <div className="flex gap-3">
              <Button
                onClick={handleVerifyElectricity}
                disabled={!selectedElectricityProvider || !meterNumber || isVerifyingElectricity}
                className="bg-slate-700 hover:bg-slate-600 text-white"
              >
                {isVerifyingElectricity ? 'Verifying...' : 'Verify Meter'}
              </Button>
            </div>

            {electricityCustomerName && (
              <div className="p-3 rounded bg-green-600/10 border border-green-600/30 text-green-300">
                Customer: {electricityCustomerName}
              </div>
            )}

            {electricityMessage && (
              <div className="p-3 rounded bg-slate-700 text-slate-200 border border-slate-600">
                {electricityMessage}
              </div>
            )}

            <Button
              onClick={handleBuyElectricity}
              disabled={!canBuyElectricity || isBuyingElectricity}
              className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white font-semibold py-6"
            >
              {isBuyingElectricity ? 'Processing...' : `Buy Electricity ₦${electricityAmount || '0'}`}
            </Button>
          </CardContent>
        </Card>
      )}

      {activeService === 'cable' && (
        <Card className="bg-slate-800 border-slate-700">
          <CardHeader>
            <CardTitle className="text-white">Cable Subscription</CardTitle>
            <CardDescription className="text-slate-400">
              Verify subscriber and choose a bouquet
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex gap-3">
              <Button
                onClick={loadCableProviders}
                disabled={isLoadingCableProviders}
                className="bg-slate-700 hover:bg-slate-600 text-white"
              >
                {isLoadingCableProviders ? 'Loading...' : 'Reload Providers'}
              </Button>
            </div>

            <select
              value={selectedCableProvider}
              onChange={(e) => setSelectedCableProvider(e.target.value)}
              className="w-full rounded-md bg-slate-700 border border-slate-600 text-white px-3 py-2"
            >
              <option value="">Choose cable provider</option>
              {cableProviders.map((provider, index) => (
                <option
                  key={`${provider.providerId || provider.identifier || provider.id || index}`}
                  value={String(provider.providerId || provider.identifier || provider.id || '')}
                >
                  {provider.name}
                </option>
              ))}
            </select>

            <Input
              type="text"
              placeholder="Smartcard / IUC Number"
              value={smartcardNumber}
              onChange={(e) => setSmartcardNumber(e.target.value)}
              className="bg-slate-700 border-slate-600 text-white"
            />

            <div className="flex gap-3">
              <Button
                onClick={handleVerifyCable}
                disabled={!selectedCableProvider || !smartcardNumber || isVerifyingCable}
                className="bg-slate-700 hover:bg-slate-600 text-white"
              >
                {isVerifyingCable ? 'Verifying...' : 'Verify Subscriber'}
              </Button>
            </div>

            {cableCustomerName && (
              <div className="p-3 rounded bg-green-600/10 border border-green-600/30 text-green-300">
                Customer: {cableCustomerName}
              </div>
            )}

            <select
              value={selectedCablePlan}
              onChange={(e) => setSelectedCablePlan(e.target.value)}
              className="w-full rounded-md bg-slate-700 border border-slate-600 text-white px-3 py-2"
              disabled={!selectedCableProvider || isLoadingCablePlans}
            >
              <option value="">
                {isLoadingCablePlans ? 'Loading plans...' : 'Choose cable plan'}
              </option>
              {cablePlans.map((plan, index) => (
                <option
                  key={`${plan.planId || plan.code || plan.id || index}`}
                  value={String(plan.planId || plan.code || plan.id || '')}
                >
                  {plan.name} - ₦{plan.amount}
                </option>
              ))}
            </select>

            {cableMessage && (
              <div className="p-3 rounded bg-slate-700 text-slate-200 border border-slate-600">
                {cableMessage}
              </div>
            )}

            <Button
              onClick={handleBuyCable}
              disabled={!canBuyCable || isBuyingCable}
              className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white font-semibold py-6"
            >
              {isBuyingCable ? 'Processing...' : 'Buy Cable Subscription'}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}