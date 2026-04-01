'use client'

import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'

export default function VerifyIdentityClient() {
  const searchParams = useSearchParams()
  const router = useRouter()

  const method = (searchParams.get('method') || 'nin').toLowerCase()
  const userId = searchParams.get('userId') || ''
  const fullName = searchParams.get('fullName') || ''

  const [identifier, setIdentifier] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  const label = method === 'bvn' ? 'BVN' : 'NIN'

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setMessage('')
    setErrorMessage('')

    try {
      const response = await fetch('/api/identity/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          method,
          identifier,
          fullName,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        setErrorMessage(result.error || 'Verification failed.')
        return
      }

      setMessage(result.message || 'Verification started successfully.')

      setTimeout(() => {
        router.push('/login')
      }, 1500)
    } catch {
      setErrorMessage('Could not submit verification request.')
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

          <h1 className="mt-2 text-3xl font-bold text-white">
            Verify with {label}
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-400">
            Enter your {label} to continue identity verification.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-200">
                {label} number
              </label>
              <input
                type="text"
                required
                inputMode="numeric"
                maxLength={11}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value.replace(/\D/g, ''))}
                placeholder={`Enter your ${label}`}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500"
              />
            </div>

            {!userId ? (
              <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm text-amber-300">
                Missing user information. Please restart verification from the registration flow.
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

            <button
              type="submit"
              disabled={loading || !userId}
              className="inline-flex w-full items-center justify-center rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-70"
            >
              {loading ? 'Submitting...' : `Verify ${label}`}
            </button>
          </form>
        </div>
      </div>
    </main>
  )
}