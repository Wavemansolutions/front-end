'use client'

import { useEffect, useMemo, useState } from 'react'
import ServiceBackButton from '@/components/dashboard/service-back-button'
import TransactionSuccessFlash from '@/components/transaction-success-flash'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { createClient } from '@/lib/supabase/client'
import { useServiceStatus } from '@/lib/services/status'
import ServiceBlocked from '@/components/services/service-blocked'

type ShowmaxPlan = {
  code: string
  name: string
  amount: number
}

function normalizePhone(value: string) {
  return String(value || '').replace(/\D/g, '').slice(0, 15)
}

function normalizeEmail(value: string) {
  return String(value || '').trim().toLowerCase()
}

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

function formatMoney(value: number) {
  return `₦${Number(value || 0).toLocaleString()}`
}

export default function ShowmaxPage() {
  const serviceState = useServiceStatus('showmax')
  const supabase = createClient()
  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || ''

  const [plans, setPlans] = useState<ShowmaxPlan[]>([])
  const [selectedPlanCode, setSelectedPlanCode] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [walletBalance, setWalletBalance] = useState(0)
  const [message, setMessage] = useState('')
  const [lastReference, setLastReference] = useState('')
  const [lastReceiptNumber, setLastReceiptNumber] = useState('')
  const [lastTransactionId, setLastTransactionId] = useState('')
  const [isLoadingPlans, setIsLoadingPlans] = useState(false)
  const [isLoadingWallet, setIsLoadingWallet] = useState(false)
  const [isBuying, setIsBuying] = useState(false)
  const [successOpen, setSuccessOpen] = useState(false)
  const [successTitle, setSuccessTitle] = useState('Transaction Successful')
  const [successSubtitle, setSuccessSubtitle] = useState('Your Showmax purchase was completed successfully.')

  const normalizedPhone = useMemo(() => normalizePhone(phone), [phone])
  const normalizedEmail = useMemo(() => normalizeEmail(email), [email])

  const selectedPlan = useMemo(() => {
    return plans.find((item) => item.code === selectedPlanCode) || null
  }, [plans, selectedPlanCode])

  const openSuccess = (title: string, subtitle: string) => {
    setSuccessTitle(title)
    setSuccessSubtitle(subtitle)
    setSuccessOpen(true)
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

  const loadWalletBalance = async () => {
    try {
      setIsLoadingWallet(true)

      const token = await getFreshAccessToken()
      const res = await fetch(`${backendUrl}/api/wallet/balance`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Failed to load wallet balance')
      }

      setWalletBalance(Number(data.balance || 0))
    } catch (error: any) {
      setMessage(error.message || 'Failed to load wallet balance')
    } finally {
      setIsLoadingWallet(false)
    }
  }

  const loadUserEmail = async () => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (session?.user?.email) {
        setEmail(session.user.email)
      }
    } catch {
      // ignore
    }
  }

  const loadPlans = async () => {
    try {
      setIsLoadingPlans(true)
      setMessage('')

      const res = await fetch(`${backendUrl}/api/showmax/plans`, {
        cache: 'no-store',
      })
      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Failed to load Showmax plans')
      }

      const rows = Array.isArray(data?.plans) ? data.plans : []
      setPlans(rows)

      if (rows.length > 0) {
        setSelectedPlanCode(rows[0].code)
      } else {
        setSelectedPlanCode('')
      }
    } catch (error: any) {
      setMessage(error.message || 'Failed to load Showmax plans')
      setPlans([])
      setSelectedPlanCode('')
    } finally {
      setIsLoadingPlans(false)
    }
  }

  useEffect(() => {
    void loadPlans()
    void loadWalletBalance()
    void loadUserEmail()
  }, [])

  const handlePurchase = async () => {
    try {
      if (!normalizedPhone) {
        setMessage('Enter your phone number.')
        return
      }

      if (!normalizedEmail) {
        setMessage('Enter your email address.')
        return
      }

      if (!isValidEmail(normalizedEmail)) {
        setMessage('Enter a valid email address.')
        return
      }

      if (!selectedPlan) {
        setMessage('Select a Showmax package.')
        return
      }

      const numericAmount = Number(selectedPlan.amount || 0)
      if (Number.isNaN(numericAmount) || numericAmount <= 0) {
        setMessage('Invalid Showmax package amount.')
        return
      }

      if (numericAmount > walletBalance) {
        setMessage('Insufficient wallet balance.')
        return
      }

      setIsBuying(true)
      setMessage('')
      setLastReference('')
      setLastReceiptNumber('')
      setLastTransactionId('')

      const token = await getFreshAccessToken()

      const res = await fetch(`${backendUrl}/api/showmax/purchase`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          phone: normalizedPhone,
          email: normalizedEmail,
          variationCode: selectedPlan.code,
          amount: numericAmount,
        }),
      })

      const data = await res.json()

      if (!res.ok || data.success !== true) {
        throw new Error(data.error || 'Showmax purchase failed')
      }

      setLastReference(String(data.reference || ''))
      setLastReceiptNumber(String(data.receiptNumber || ''))
      setLastTransactionId(String(data.vtpassTransactionId || ''))
      setWalletBalance(Number(data.balance || 0))

      setMessage(
        data.pending
          ? `Purchase submitted. New balance: ${formatMoney(Number(data.balance || 0))}. Reference: ${data.reference || 'N/A'}`
          : `Showmax subscription successful. Reference: ${data.reference || 'N/A'}`
      )

      openSuccess(
        data.pending ? 'Showmax Purchase Submitted' : 'Showmax Purchase Successful',
        `${selectedPlan.name} | ${normalizedPhone} | Ref: ${data.reference || 'N/A'}`
      )
    } catch (error: any) {
      setMessage(error.message || 'Showmax purchase failed')
    } finally {
      setIsBuying(false)
    }
  }

  const canBuy =
    normalizedPhone !== '' &&
    normalizedEmail !== '' &&
    isValidEmail(normalizedEmail) &&
    selectedPlan !== null &&
    !isBuying

  if (serviceState.loading) {
    return <div className="p-6 text-sm text-slate-400">Loading service...</div>
  }

  if (serviceState.isBlocked) {
    return <ServiceBlocked title="Showmax" status={serviceState.status} reason={serviceState.reason} />
  }

  return (
    <div className="space-y-6 p-4 sm:p-6 md:p-8">
      <TransactionSuccessFlash
        open={successOpen}
        onClose={() => setSuccessOpen(false)}
        title={successTitle}
        subtitle={successSubtitle}
      />

      <ServiceBackButton />

      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">Showmax</h1>
        <p className="mt-1 text-slate-400">
          Choose any Showmax package  and subscribe instantly.
        </p>
      </div>

      <Card className="border-slate-800 bg-slate-900 text-white">
        <CardHeader>
          <CardTitle>Buy Showmax</CardTitle>
          <CardDescription className="text-slate-400">
            Select a package, enter your details, and complete your subscription .
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300">
            Buy Showmax and get <span className="font-semibold">₦1 bonus</span> added to your wallet after every successful purchase.
          </div>

          <div className="rounded-xl border border-slate-700 bg-slate-800 p-4">
            <p className="text-sm text-slate-300">Wallet Balance</p>
            <p className="mt-1 text-xl font-bold text-white">
              {isLoadingWallet ? 'Loading...' : formatMoney(walletBalance)}
            </p>
          </div>

          <div>
            <label className="mb-2 block text-sm text-slate-300">Subscriber Phone Number</label>
            <Input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Enter phone number"
              className="border-slate-700 bg-slate-800 text-white"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-slate-300">Email Address</label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter email address"
              className="border-slate-700 bg-slate-800 text-white"
            />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="block text-sm text-slate-300">Showmax Packages</label>
              {isLoadingPlans ? (
                <span className="text-xs text-slate-400">Loading packages...</span>
              ) : (
                <span className="text-xs text-slate-400">{plans.length} package(s)</span>
              )}
            </div>

            {plans.length === 0 ? (
              <div className="rounded-lg border border-slate-700 bg-slate-800 p-4 text-sm text-slate-300">
                {isLoadingPlans ? 'Loading Showmax packages...' : 'No Showmax packages found.'}
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {plans.map((plan) => {
                  const isSelected = selectedPlanCode === plan.code

                  return (
                    <button
                      key={plan.code}
                      type="button"
                      onClick={() => setSelectedPlanCode(plan.code)}
                      className={`rounded-xl border p-4 text-left transition ${
                        isSelected
                          ? 'border-blue-500 bg-blue-500/15 shadow-lg'
                          : 'border-slate-700 bg-slate-800 hover:border-slate-500'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold text-white">{plan.name}</p>
                          <p className="mt-1 text-xs text-slate-400">Code: {plan.code}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-emerald-400">{formatMoney(plan.amount)}</p>
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          <div className="rounded-lg border border-slate-700 bg-slate-800 p-4">
            <p className="text-sm text-slate-300">Selected Package</p>
            <p className="mt-1 text-base font-semibold text-white">
              {selectedPlan ? selectedPlan.name : 'No package selected'}
            </p>
            <p className="mt-1 text-sm text-emerald-400">
              Amount: {selectedPlan ? formatMoney(selectedPlan.amount) : '₦0'}
            </p>
          </div>

          <Button
            type="button"
            onClick={handlePurchase}
            disabled={!canBuy}
            className="w-full bg-blue-600 hover:bg-blue-700"
          >
            {isBuying ? 'Processing...' : 'Buy Showmax'}
          </Button>

          {message ? (
            <div className="rounded-md border border-orange-500/20 bg-orange-500/10 p-3 text-sm text-orange-300">
              {message}
            </div>
          ) : null}

          {lastReference || lastReceiptNumber || lastTransactionId ? (
            <div className="space-y-2 rounded-md border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-300">
              <p className="font-semibold">Last Showmax Purchase</p>
              {lastReference ? <p>Reference: {lastReference}</p> : null}
              {lastTransactionId ? <p>Transaction ID: {lastTransactionId}</p> : null}
              {lastReceiptNumber ? <p>Receipt Number: {lastReceiptNumber}</p> : null}
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}