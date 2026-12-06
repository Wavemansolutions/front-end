'use client'

import { useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useServiceStatus } from '@/lib/services/status'
import ServiceBlocked from '@/components/services/service-blocked'
import ServiceBackButton from '@/components/dashboard/service-back-button'

type Plan = {
  code: string
  name: string
  amount: number
}

export default function JambPage() {
  const serviceState = useServiceStatus('jamb')
  const supabase = createClient()
  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || ''

  const [plans, setPlans] = useState<Plan[]>([])
  const [selectedPlanCode, setSelectedPlanCode] = useState('')
  const [profileId, setProfileId] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [customerName, setCustomerName] = useState('')
  const [message, setMessage] = useState('')
  const [purchasedCode, setPurchasedCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [verifying, setVerifying] = useState(false)

  const selectedPlan = useMemo(
    () => plans.find((item) => item.code === selectedPlanCode) || null,
    [plans, selectedPlanCode]
  )

  useEffect(() => {
    const load = async () => {
      const res = await fetch(`${backendUrl}/api/education/jamb/plans`)
      const data = await res.json()
      if (res.ok && Array.isArray(data.plans)) {
        setPlans(data.plans)
        if (data.plans[0]) setSelectedPlanCode(data.plans[0].code)
      }
    }

    const loadEmail = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession()
      if (session?.user?.email) setEmail(session.user.email)
    }

    void load()
    void loadEmail()
  }, [backendUrl, supabase])

  const handleVerify = async () => {
    try {
      setVerifying(true)
      setMessage('')
      setCustomerName('')

      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.access_token) throw new Error('Please sign in again')
      const token = session.access_token
      const res = await fetch(`${backendUrl}/api/education/jamb/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ profileId, variationCode: selectedPlanCode }),
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Verification failed')

      setCustomerName(data.customerName || '')
      setMessage(`Verified: ${data.customerName || 'Profile ID verified'}`)
    } catch (error: any) {
      setMessage(error.message || 'Verification failed')
    } finally {
      setVerifying(false)
    }
  }

  const handleBuy = async () => {
    try {
      setLoading(true)
      setMessage('')

      const {
        data: { session },
      } = await supabase.auth.getSession()

      const res = await fetch(`${backendUrl}/api/education/jamb/purchase`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session?.access_token || ''}`,
        },
        body: JSON.stringify({
          profileId,
          phone,
          email,
          variationCode: selectedPlanCode,
          amount: selectedPlan?.amount || 0,
        }),
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'JAMB purchase failed')

      setPurchasedCode(data.purchasedCode || '')
      setMessage(`JAMB PIN purchase successful. Ref: ${data.reference}`)
    } catch (error: any) {
      setMessage(error.message || 'JAMB purchase failed')
    } finally {
      setLoading(false)
    }
  }

  if (serviceState.loading) {
    return <div className="p-6 text-sm text-slate-400">Loading service...</div>
  }

  if (serviceState.isBlocked) {
    return <ServiceBlocked title="JAMB PIN" status={serviceState.status} reason={serviceState.reason} />
  }

  return (
    <div className="space-y-6 p-4 sm:p-6 md:p-8 text-white">
      <ServiceBackButton />
      <div>
        <h1 className="text-3xl font-bold">JAMB PIN</h1>
        <p className="mt-2 text-slate-400">Verify JAMB profile ID and buy PIN.</p>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6 space-y-4">
        <div>
          <label className="mb-2 block text-sm text-slate-300">JAMB Profile ID</label>
          <input value={profileId} onChange={(e) => setProfileId(e.target.value)} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3" />
        </div>

        <div>
          <label className="mb-2 block text-sm text-slate-300">Phone Number</label>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3" />
        </div>

        <div>
          <label className="mb-2 block text-sm text-slate-300">Email Address</label>
          <input value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3" />
        </div>

        <div>
          <label className="mb-2 block text-sm text-slate-300">PIN Type</label>
          <select value={selectedPlanCode} onChange={(e) => setSelectedPlanCode(e.target.value)} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3">
            {plans.map((plan) => (
              <option key={plan.code} value={plan.code}>
                {plan.name} - ₦{Number(plan.amount).toLocaleString()}
              </option>
            ))}
          </select>
        </div>

        <button onClick={handleVerify} disabled={verifying} className="w-full rounded-lg bg-orange-600 px-4 py-3 font-medium hover:bg-orange-700">
          {verifying ? 'Verifying...' : 'Verify Profile ID'}
        </button>

        {customerName ? (
          <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-4">
            <p className="font-semibold text-emerald-300">Verified Name</p>
            <p className="mt-2">{customerName}</p>
          </div>
        ) : null}

        <button onClick={handleBuy} disabled={loading || !customerName} className="w-full rounded-lg bg-blue-600 px-4 py-3 font-medium hover:bg-blue-700 disabled:opacity-50">
          {loading ? 'Processing...' : 'Buy JAMB PIN'}
        </button>

        {message ? <div className="rounded-lg bg-slate-800 p-4 text-sm">{message}</div> : null}

        {purchasedCode ? (
          <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-4">
            <p className="font-semibold text-emerald-300">Purchased PIN</p>
            <p className="mt-2 break-all">{purchasedCode}</p>
          </div>
        ) : null}
      </div>
    </div>
  )
}