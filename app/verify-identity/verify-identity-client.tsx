'use client'

import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'

export default function VerifyIdentityClient() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const userId = searchParams.get('userId') || ''
  const firstName = searchParams.get('firstName') || ''
  const lastName = searchParams.get('lastName') || ''
  const phone = searchParams.get('phone') || ''
  const initialDob = searchParams.get('dateOfBirth') || ''

  const [bvn, setBvn] = useState('')
  const [dateOfBirth, setDateOfBirth] = useState(initialDob)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setMessage('')
    setErrorMessage('')

    try {
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL

      if (!backendUrl) {
        throw new Error('Missing NEXT_PUBLIC_BACKEND_URL')
      }

      const response = await fetch(`${backendUrl}/api/identity/verify-bvn`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          bvn,
          firstName,
          lastName,
          dateOfBirth,
          mobileNo: phone,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        setErrorMessage(result.error || 'BVN verification failed.')
        return
      }

      if (result.verified) {
        setMessage('BVN verification successful. Redirecting to login...')
        setTimeout(() => {
          router.push('/login')
        }, 1500)
        return
      }

      setErrorMessage(result.message || 'BVN details do not fully match.')
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Unable to verify BVN right now.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-10 text-white">
      <div className="mx-auto flex min-h-[80vh] max-w-2xl items-center justify-center">
        <div className="w-full rounded-3xl border border-slate-800 bg-slate-900 p-8 shadow-2xl">
          <img
            src="/logo.png"
            alt="Minimal Topup Technologies"
            className="mb-6 h-14 w-auto object-contain"
          />

          <p className="text-sm font-medium uppercase tracking-[0.2em] text-blue-400">
            Minimal Topup Technologies
          </p>

          <h1 className="mt-2 text-3xl font-bold text-white">Verify with BVN</h1>

          <p className="mt-2 text-sm leading-6 text-slate-400">
            Enter your BVN details exactly as registered with your bank.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-200">
                  First name
                </label>
                <input
                  type="text"
                  value={firstName}
                  disabled
                  className="w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-sm text-slate-300"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-200">
                  Last name
                </label>
                <input
                  type="text"
                  value={lastName}
                  disabled
                  className="w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-sm text-slate-300"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-200">
                Phone number
              </label>
              <input
                type="text"
                value={phone}
                disabled
                className="w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-sm text-slate-300"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-200">
                BVN
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={11}
                required
                value={bvn}
                onChange={(e) => setBvn(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter your 11-digit BVN"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-200">
                Date of birth
              </label>
              <input
                type="date"
                required
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-blue-500"
              />
            </div>

            {!userId ? (
              <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm text-amber-300">
                Missing user information. Please return to registration and try again.
              </div>
            ) : null}

            {errorMessage ? (
              <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                {errorMessage}
              </div>
            ) : null}

            {message ? (
              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
                {message}
              </div>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="submit"
                disabled={loading || !userId}
                className="inline-flex w-full items-center justify-center rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-70"
              >
                {loading ? 'Verifying BVN...' : 'Verify BVN'}
              </button>

              <button
                type="button"
                onClick={() => router.push('/login')}
                className="inline-flex w-full items-center justify-center rounded-xl border border-slate-700 px-4 py-3 text-sm font-semibold text-slate-200 transition hover:bg-slate-800"
              >
                Skip for now
              </button>
            </div>
          </form>
        </div>
      </div>
    </main>
  )
}
