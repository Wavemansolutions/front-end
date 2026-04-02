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

export default function DataPage() {
  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL

  const [phoneNumber, setPhoneNumber] = useState('')
  const [countryCode] = useState('NG')
  const [operators, setOperators] = useState<ProviderOperator[]>([])
  const [selectedOperatorId, setSelectedOperatorId] = useState('')
  const [detectedOperator, setDetectedOperator] = useState<ProviderOperator | null>(null)
  const [dataPlans, setDataPlans] = useState<DataPlan[]>([])
  const [selectedDataPlanId, setSelectedDataPlanId] = useState('')
  const [message, setMessage] = useState('')
  const [isLoadingOperators, setIsLoadingOperators] = useState(false)
  const [isLoadingDataPlans, setIsLoadingDataPlans] = useState(false)
  const [isDetecting, setIsDetecting] = useState(false)
  const [isBuying, setIsBuying] = useState(false)
  const [successOpen, setSuccessOpen] = useState(false)

  const didLoadOperators = useRef(false)

  useEffect(() => {
    if (didLoadOperators.current) return
    didLoadOperators.current = true
    void loadOperators()
  }, [])

  useEffect(() => {
    if (!selectedOperatorId) {
      setDataPlans([])
      setSelectedDataPlanId('')
      return
    }

    void loadDataPlans(selectedOperatorId)
  }, [selectedOperatorId])

  const selectedDataPlan = useMemo(() => {
    return dataPlans.find((plan) => plan.id === selectedDataPlanId) || null
  }, [dataPlans, selectedDataPlanId])

  const loadOperators = async () => {
    try {
      setIsLoadingOperators(true)
      setMessage('')

      const res = await fetch(`${backendUrl}/api/data/operators/NG`)
      const data = await res.json()

      if (!res.ok) throw new Error(data.error || 'Failed to load data operators')

      const nextOperators = Array.isArray(data) ? data : []
      setOperators(nextOperators)

      if (!nextOperators.length) {
        setMessage('No data operators returned')
      }
    } catch (error: any) {
      setMessage(error.message || 'Failed to load data operators')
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

      const res = await fetch(`${backendUrl}/api/data/detect-operator`, {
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
      setMessage(plans.length ? 'Data plans loaded' : 'No data plans found')
    } catch (error: any) {
      setMessage(error.message || 'Failed to load data plans')
    } finally {
      setIsLoadingDataPlans(false)
    }
  }

  const handleBuyData = async () => {
    try {
      const token = getStoredToken()
      if (!token) {
        setMessage('You are not logged in. Please log in again.')
        return
      }

      const normalizedPhone = normalizePhone(phoneNumber)
      if (!normalizedPhone || !selectedOperatorId || !selectedDataPlan) {
        setMessage('Fill phone number, select network, and choose a data plan')
        return
      }

      setIsBuying(true)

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

      setMessage(
        `Data purchase successful. Charged: ₦${Number(
          data.chargedAmount ?? selectedDataPlan.sellingAmount
        ).toLocaleString()}. New balance: ₦${Number(data.balance || 0).toLocaleString()}`
      )
      setSuccessOpen(true)
    } catch (error: any) {
      setMessage(error.message || 'Data purchase failed')
    } finally {
      setIsBuying(false)
    }
  }

  const canBuy = normalizePhone(phoneNumber).length >= 11 && selectedOperatorId !== '' && selectedDataPlan !== null

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6">
      <TransactionSuccessFlash
        open={successOpen}
        onClose={() => setSuccessOpen(false)}
        title="Data Purchase Successful"
        message="Your data order was completed successfully."
      />

      <Card className="bg-slate-900 border-slate-800 text-white max-w-3xl">
        <CardHeader>
          <CardTitle>Data</CardTitle>
          <CardDescription className="text-slate-400">
            Buy data bundles from the standalone data page.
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
            {isDetecting ? 'Detecting...' : 'Auto Detect Data Operator'}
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
            <label className="text-sm text-slate-300 block mb-2">Data Plan</label>
            <select
              value={selectedDataPlanId}
              onChange={(e) => setSelectedDataPlanId(e.target.value)}
              className="w-full rounded-md bg-slate-800 border border-slate-700 text-white px-3 py-2"
              disabled={!selectedOperatorId || isLoadingDataPlans}
            >
              <option value="">{isLoadingDataPlans ? 'Loading plans...' : 'Choose data plan'}</option>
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
            <div className="rounded-md border border-slate-700 bg-slate-800 p-3 text-sm text-slate-300 space-y-1">
              <div>Plan: {selectedDataPlan.description}</div>
              <div>Selling Price: ₦{Number(selectedDataPlan.sellingAmount).toLocaleString()}</div>
              <div>Provider Amount: ₦{Number(selectedDataPlan.providerAmount).toLocaleString()}</div>
              {selectedDataPlan.validity ? <div>Validity: {selectedDataPlan.validity}</div> : null}
            </div>
          ) : null}

          <Button
            type="button"
            onClick={handleBuyData}
            disabled={!canBuy || isBuying}
            className="w-full bg-blue-600 hover:bg-blue-700"
          >
            {isBuying
              ? 'Processing...'
              : `Buy Data ${selectedDataPlan ? `₦${Number(selectedDataPlan.sellingAmount).toLocaleString()}` : ''}`}
          </Button>

          {message ? <div className="text-sm text-slate-300">{message}</div> : null}
        </CardContent>
      </Card>
    </div>
  )
}
