'use client'

import { useEffect, useState } from 'react'

interface Operator {
  id: number
  name: string
}

interface Plan {
  id: number
  name: string
  amount: number
}

export default function DataPage() {
  const [operators, setOperators] = useState<Operator[]>([])
  const [plans, setPlans] = useState<Plan[]>([])
  const [selectedOperator, setSelectedOperator] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  /**
   * ✅ FIX BACKEND URL
   */
  const rawBackendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || ''

  const backendUrl = rawBackendUrl
    ? rawBackendUrl.startsWith('http://') ||
      rawBackendUrl.startsWith('https://')
      ? rawBackendUrl.replace(/\/+$/, '')
      : `https://${rawBackendUrl.replace(/\/+$/, '')}`
    : ''

  useEffect(() => {
    if (!backendUrl) {
      setError('Backend URL is missing')
      return
    }

    fetch(`${backendUrl}/api/data/operators/NG`)
      .then((res) => res.json())
      .then((data) => {
        setOperators(data)
      })
      .catch(() => {
        setError('Cannot reach backend. Check Vercel env and Railway.')
      })
  }, [backendUrl])

  const loadPlans = (operatorId: number) => {
    setSelectedOperator(operatorId)

    fetch(`${backendUrl}/api/data/plans/${operatorId}`)
      .then((res) => res.json())
      .then((data) => {
        setPlans(data)
      })
      .catch(() => {
        setError('Failed to load plans')
      })
  }

  return (
    <div className="p-6">
      <h1 className="text-xl font-bold mb-4">Buy Data</h1>

      {error && (
        <div className="bg-red-100 text-red-600 p-3 mb-4 rounded">
          {error}
        </div>
      )}

      <div className="mb-6">
        <h2 className="font-semibold mb-2">Select Operator</h2>
        <div className="flex gap-2 flex-wrap">
          {operators.map((op) => (
            <button
              key={op.id}
              onClick={() => loadPlans(op.id)}
              className="px-4 py-2 bg-blue-600 text-white rounded"
            >
              {op.name}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h2 className="font-semibold mb-2">Plans</h2>
        {plans.length === 0 && <p>No plans loaded</p>}

        <div className="grid grid-cols-2 gap-4">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className="border p-3 rounded shadow-sm"
            >
              <p className="font-medium">{plan.name}</p>
              <p>₦{plan.amount}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}