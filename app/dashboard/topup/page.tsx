'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import TransactionSuccessFlash from '@/components/transaction-success-flash'

type ProviderOperator = {
  id?: number
  operatorId?: number
  name: string
  logoUrls?: string[]
  data?: boolean
  bundle?: boolean
  localFixedAmounts?: number[]
  localFixedAmountsDescriptions?: Record<string, string>
}

interface DataPlan {
  id: string
  providerAmount: number
  amount: number
  sellingAmount: number
  description: string
  validity?: string | null
  category?: string | null
  adminOverride?: boolean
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

export default function TopupPage() {
  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL

  const [phoneNumber, setPhoneNumber] = useState('')
  const [countryCode] = useState('NG')

  const [airtimeAmount, setAirtimeAmount] = useState('')
  const [airtimeMessage, setAirtimeMessage] = useState('')
  const [airtimeOperators, setAirtimeOperators] = useState<ProviderOperator[]>([])
  const [selectedAirtimeOperatorId, setSelectedAirtimeOperatorId] = useState<string>('')
  const [detectedAirtimeOperator, setDetectedAirtimeOperator] = useState<ProviderOperator | null>(null)
  const [isLoadingAirtimeOperators, setIsLoadingAirtimeOperators] = useState(false)
  const [isDetectingAirtime, setIsDetectingAirtime] = useState(false)
  const [buyingAirtime, setBuyingAirtime] = useState(false)

  const [dataOperators, setDataOperators] = useState<ProviderOperator[]>([])
  const [selectedDataOperatorId, setSelectedDataOperatorId] = useState<string>('')
  const [detectedDataOperator, setDetectedDataOperator] = useState<ProviderOperator | null>(null)
  const [dataPlans, setDataPlans] = useState<DataPlan[]>([])
  const [selectedDataPlanId, setSelectedDataPlanId] = useState<string>('')
  const [dataMessage, setDataMessage] = useState('')
  const [isLoadingDataOperators, setIsLoadingDataOperators] = useState(false)
  const [isLoadingDataPlans, setIsLoadingDataPlans] = useState(false)
  const [isDetectingData, setIsDetectingData] = useState(false)
  const [isBuyingData, setIsBuyingData] = useState(false)

  const [successOpen, setSuccessOpen] = useState(false)
  const [successTitle, setSuccessTitle] = useState('Transaction Successful')
  const [successMessage, setSuccessMessage] = useState('Your transaction was completed successfully.')

  const didLoadOperators = useRef(false)
  const lastDetectedAirtimePhoneRef = useRef('')
  const lastDetectedDataPhoneRef = useRef('')

  const openSuccess = (title: string, message: string) => {
    setSuccessTitle(title)
    setSuccessMessage(message)
    setSuccessOpen(true)
  }

  useEffect(() => {
    if (didLoadOperators.current) return
    didLoadOperators.current = true

    loadAirtimeOperators()
    loadDataOperators()
  }, [])

  useEffect(() => {
    if (!selectedDataOperatorId) {
      setDataPlans([])
      setSelectedDataPlanId('')
      return
    }

    loadDataPlans(selectedDataOperatorId)
  }, [selectedDataOperatorId])

  const selectedDataPlan = useMemo(() => {
    return dataPlans.find((plan) => plan.id === selectedDataPlanId) || null
  }, [dataPlans, selectedDataPlanId])

  const loadAirtimeOperators = async () => {
    try {
      setIsLoadingAirtimeOperators(true)
      setAirtimeMessage('')

      const res = await fetch(`${backendUrl}/api/airtime/operators/NG`)
      const data = await res.json()

      if (!res.ok) throw new Error(data.error || 'Failed to load airtime operators')

      const operators = Array.isArray(data) ? data : []
      setAirtimeOperators(operators)

      if (!operators.length) {
        setAirtimeMessage('No airtime operators returned')
      }
    } catch (error: any) {
      setAirtimeMessage(error.message || 'Failed to load airtime operators')
    } finally {
      setIsLoadingAirtimeOperators(false)
    }
  }

  const handleDetectAirtimeOperator = async (phoneOverride?: string) => {
    try {
      const normalizedPhone = phoneOverride || normalizePhone(phoneNumber)
      if (!isDetectableNigeriaNumber(normalizedPhone)) {
        setAirtimeMessage('Enter a valid Nigerian number')
        return
      }

      if (!airtimeOperators.length) {
        await loadAirtimeOperators()
      }

      setIsDetectingAirtime(true)

      const res = await fetch(`${backendUrl}/api/airtime/detect-operator`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: normalizedPhone, countryCode }),
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Operator detection failed')

      const detectedId = String(data.operatorId || data.id || '')
      const matchedOperator =
        airtimeOperators.find((op) => String(op.operatorId || op.id) === detectedId) || data

      setDetectedAirtimeOperator(matchedOperator)
      setSelectedAirtimeOperatorId(detectedId)
      setAirtimeMessage(`Detected operator: ${matchedOperator.name}`)
      lastDetectedAirtimePhoneRef.current = normalizedPhone
    } catch {
      setDetectedAirtimeOperator(null)
      setAirtimeMessage('Auto-detect failed. Select operator manually below.')
    } finally {
      setIsDetectingAirtime(false)
    }
  }

  const loadDataOperators = async () => {
    try {
      setIsLoadingDataOperators(true)
      setDataMessage('')

      const res = await fetch(`${backendUrl}/api/data/operators/NG`)
      const data = await res.json()

      if (!res.ok) throw new Error(data.error || 'Failed to load data operators')

      const operators = Array.isArray(data) ? data : []
      setDataOperators(operators)

      if (!operators.length) {
        setDataMessage('No data operators returned')
      }
    } catch (error: any) {
      setDataMessage(error.message || 'Failed to load data operators')
    } finally {
      setIsLoadingDataOperators(false)
    }
  }

  const handleDetectDataOperator = async (phoneOverride?: string) => {
    try {
      const normalizedPhone = phoneOverride || normalizePhone(phoneNumber)
      if (!isDetectableNigeriaNumber(normalizedPhone)) {
        setDataMessage('Enter a valid Nigerian number')
        return
      }

      if (!dataOperators.length) {
        await loadDataOperators()
      }

      setIsDetectingData(true)

      const res = await fetch(`${backendUrl}/api/data/detect-operator`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: normalizedPhone, countryCode }),
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Operator detection failed')

      const detectedId = String(data.operatorId || data.id || '')
      const matchedOperator =
        dataOperators.find((op) => String(op.operatorId || op.id) === detectedId) || data

      setDetectedDataOperator(matchedOperator)
      setSelectedDataOperatorId(detectedId)
      setDataMessage(`Detected operator: ${matchedOperator.name}`)
      lastDetectedDataPhoneRef.current = normalizedPhone
    } catch {
      setDetectedDataOperator(null)
      setDataMessage('Auto-detect failed. Select operator manually below.')
    } finally {
      setIsDetectingData(false)
    }
  }

  const loadDataPlans = async (operatorId: string) => {
    try {
      setIsLoadingDataPlans(true)
      setDataPlans([])
      setSelectedDataPlanId('')

      const res = await fetch(`${backendUrl}/api/data/plans/${operatorId}`)
      const data = await res.json()

      if (!res.ok) throw new Error(data.error || 'Failed to load data plans')

      let plans: DataPlan[] = []

      if (Array.isArray(data.plans) && data.plans.length) {
        plans = data.plans.map((plan: any) => ({
          id: String(plan.id || `${plan.providerAmount}-${plan.description}`),
          providerAmount: Number(plan.providerAmount ?? plan.amount),
          amount: Number(plan.amount ?? plan.sellingAmount ?? 0),
          sellingAmount: Number(plan.sellingAmount ?? plan.amount ?? 0),
          description: String(plan.description || 'Data plan'),
          validity: plan.validity || null,
          category: plan.category || null,
          adminOverride: Boolean(plan.adminOverride),
        }))
      } else {
        const fixedAmounts: number[] = Array.isArray(data.localFixedAmounts) ? data.localFixedAmounts : []
        const fixedDescriptions: Record<string, string> = data.localFixedAmountsDescriptions || {}

        plans = fixedAmounts.map((value) => ({
          id: `${value}-${fixedDescriptions[String(value)] || `₦${value} plan`}`,
          providerAmount: Number(value),
          amount: Number(value),
          sellingAmount: Number(value),
          description:
            fixedDescriptions[String(value)] ||
            fixedDescriptions[`${Number(value).toFixed(2)}`] ||
            `₦${value} plan`,
          validity: null,
          category: null,
          adminOverride: false,
        }))
      }

      setDataPlans(plans)
      setDataMessage(plans.length ? 'Data plans loaded' : 'No data plans found')
    } catch (error: any) {
      setDataMessage(error.message || 'Failed to load data plans')
    } finally {
      setIsLoadingDataPlans(false)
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
      const numericAmount = Number(airtimeAmount)

      if (!normalizedPhone || !selectedAirtimeOperatorId || !numericAmount) {
        setAirtimeMessage('Fill phone number, select network, and enter amount')
        return
      }

      setBuyingAirtime(true)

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
          amount: numericAmount,
        }),
      })

      const data = await res.json()
      if (!res.ok || data.success !== true) {
        throw new Error(data.error || 'Airtime purchase failed')
      }

      setAirtimeMessage(
        `Airtime purchase successful. New balance: ₦${Number(data.balance || 0).toLocaleString()}`
      )
      openSuccess('Airtime Purchase Successful', 'Your airtime order was completed successfully.')
    } catch (error: any) {
      setAirtimeMessage(error.message || 'Airtime purchase failed')
    } finally {
      setBuyingAirtime(false)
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
      if (!normalizedPhone || !selectedDataOperatorId || !selectedDataPlan) {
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
          amount: Number(selectedDataPlan.providerAmount),
          providerAmount: Number(selectedDataPlan.providerAmount),
          sellingAmount: Number(selectedDataPlan.sellingAmount),
          planDescription: selectedDataPlan.description,
        }),
      })

      const data = await res.json()
      if (!res.ok || data.success !== true) {
        throw new Error(data.error || 'Data purchase failed')
      }

      setDataMessage(
        `Data purchase successful. Charged: ₦${Number(
          data.chargedAmount ?? selectedDataPlan.sellingAmount
        ).toLocaleString()}. New balance: ₦${Number(data.balance || 0).toLocaleString()}`
      )
      openSuccess('Data Purchase Successful', 'Your data order was completed successfully.')
    } catch (error: any) {
      setDataMessage(error.message || 'Data purchase failed')
    } finally {
      setIsBuyingData(false)
    }
  }

  const canBuyAirtime =
    normalizePhone(phoneNumber).length >= 11 &&
    selectedAirtimeOperatorId !== '' &&
    Number(airtimeAmount) > 0

  const canBuyData =
    normalizePhone(phoneNumber).length >= 11 &&
    selectedDataOperatorId !== '' &&
    selectedDataPlan !== null

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6">
      <TransactionSuccessFlash
        open={successOpen}
        onClose={() => setSuccessOpen(false)}
        title={successTitle}
        message={successMessage}
      />

      <Card className="bg-slate-900 border-slate-800 text-white">
        <CardHeader>
          <CardTitle>Topup Services</CardTitle>
          <CardDescription className="text-slate-400">
            Buy airtime and data with your wallet balance
          </CardDescription>
        </CardHeader>
      </Card>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Card className="bg-slate-900 border-slate-800 text-white">
          <CardHeader>
            <CardTitle>Airtime</CardTitle>
            <CardDescription className="text-slate-400">
              Recharge any supported network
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
              onClick={() => handleDetectAirtimeOperator()}
              disabled={isDetectingAirtime || isLoadingAirtimeOperators}
              className="w-full bg-slate-700 hover:bg-slate-600"
            >
              {isDetectingAirtime ? 'Detecting...' : 'Auto Detect Airtime Operator'}
            </Button>

            {detectedAirtimeOperator ? (
              <div className="rounded-md border border-slate-700 bg-slate-800 p-3 text-sm text-slate-300">
                Detected: {detectedAirtimeOperator.name}
              </div>
            ) : null}

            <div>
              <label className="text-sm text-slate-300 block mb-2">Network</label>
              <select
                value={selectedAirtimeOperatorId}
                onChange={(e) => setSelectedAirtimeOperatorId(e.target.value)}
                className="w-full rounded-md bg-slate-800 border border-slate-700 text-white px-3 py-2"
              >
                <option value="">Choose network</option>
                {airtimeOperators.map((operator) => (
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
                value={airtimeAmount}
                onChange={(e) => setAirtimeAmount(e.target.value)}
                placeholder="100"
                className="bg-slate-800 border-slate-700 text-white"
              />
            </div>

            <Button
              type="button"
              onClick={handleBuyAirtime}
              disabled={!canBuyAirtime || buyingAirtime}
              className="w-full bg-blue-600 hover:bg-blue-700"
            >
              {buyingAirtime ? 'Processing...' : `Buy Airtime ${airtimeAmount ? `₦${airtimeAmount}` : ''}`}
            </Button>

            {airtimeMessage ? (
              <div className="text-sm text-slate-300">{airtimeMessage}</div>
            ) : null}
          </CardContent>
        </Card>

        <Card className="bg-slate-900 border-slate-800 text-white">
          <CardHeader>
            <CardTitle>Data</CardTitle>
            <CardDescription className="text-slate-400">
              Buy data bundles with your wallet balance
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
              onClick={() => handleDetectDataOperator()}
              disabled={isDetectingData || isLoadingDataOperators}
              className="w-full bg-slate-700 hover:bg-slate-600"
            >
              {isDetectingData ? 'Detecting...' : 'Auto Detect Data Operator'}
            </Button>

            {detectedDataOperator ? (
              <div className="rounded-md border border-slate-700 bg-slate-800 p-3 text-sm text-slate-300">
                Detected: {detectedDataOperator.name}
              </div>
            ) : null}

            <div>
              <label className="text-sm text-slate-300 block mb-2">Network</label>
              <select
                value={selectedDataOperatorId}
                onChange={(e) => setSelectedDataOperatorId(e.target.value)}
                className="w-full rounded-md bg-slate-800 border border-slate-700 text-white px-3 py-2"
              >
                <option value="">Choose network</option>
                {dataOperators.map((operator) => (
                  <option key={String(operator.operatorId || operator.id)} value={String(operator.operatorId || operator.id)}>
                    {operator.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-sm text-slate-300 block mb-2">Data Plan</label>
              <select
                value={selectedDataPlanId}
                onChange={(e) => setSelectedDataPlanId(e.target.value)}
                className="w-full rounded-md bg-slate-800 border border-slate-700 text-white px-3 py-2"
                disabled={!selectedDataOperatorId || isLoadingDataPlans}
              >
                <option value="">
                  {isLoadingDataPlans ? 'Loading plans...' : 'Choose data plan'}
                </option>
                {dataPlans.map((plan) => (
                  <option key={plan.id} value={plan.id}>
                    ₦{Number(plan.sellingAmount).toLocaleString()} - {plan.description}
                    {plan.validity ? ` (${plan.validity})` : ''}
                    {plan.adminOverride ? ' • custom price' : ''}
                  </option>
                ))}
              </select>
            </div>

            {selectedDataPlan ? (
              <div className="rounded-md border border-slate-700 bg-slate-800 p-3 text-sm text-slate-300">
                <div>Plan: {selectedDataPlan.description}</div>
                <div>Selling Price: ₦{Number(selectedDataPlan.sellingAmount).toLocaleString()}</div>
                <div>Provider Amount: ₦{Number(selectedDataPlan.providerAmount).toLocaleString()}</div>
                {selectedDataPlan.validity ? <div>Validity: {selectedDataPlan.validity}</div> : null}
              </div>
            ) : null}

            <Button
              type="button"
              onClick={handleBuyData}
              disabled={!canBuyData || isBuyingData}
              className="w-full bg-blue-600 hover:bg-blue-700"
            >
              {isBuyingData
                ? 'Processing...'
                : `Buy Data ${selectedDataPlan ? `₦${Number(selectedDataPlan.sellingAmount).toLocaleString()}` : ''}`}
            </Button>

            {dataMessage ? (
              <div className="text-sm text-slate-300">{dataMessage}</div>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}