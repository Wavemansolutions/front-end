'use client'

import { useState } from 'react'
import { useSearchParams } from 'next/navigation'

export default function VerifyIdentityPage() {
  const searchParams = useSearchParams()
  const method = searchParams.get('method') || 'nin'

  const [identifier, setIdentifier] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setMessage('')
    setErrorMessage('')

    try {
      // Placeholder for your real verification provider integration
      await new Promise((resolve) => setTimeout(resolve, 1200))

      setMessage(
        `${method.toUpperCase()} verification request submitted successfully.`
      )
      setIdentifier('')
    } catch {
      setErrorMessage('Could not submit verification.')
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
            Verify with {method.toUpperCase()}
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-400">
            Enter your {method.toUpperCase()} details to continue identity verification.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-200">
                {method.toUpperCase()} number
              </label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={method === 'nin' ? 'Enter your NIN' : 'Enter your BVN'}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500"
              />
            </div>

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
              disabled={loading}
              className="inline-flex w-full items-center justify-center rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-70"
            >
              {loading ? 'Submitting...' : `Submit ${method.toUpperCase()} verification`}
            </button>
          </form>
        </div>
      </div>
    </main>
  )
}