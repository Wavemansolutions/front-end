'use client'

import { FormEvent, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

type RegisterResponse = {
  success?: boolean
  message?: string
  error?: string
  userId?: string | null
}

export default function RegisterPage() {
  const router = useRouter()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [newUserId, setNewUserId] = useState<string | null>(null)
  const [showIdentityChoice, setShowIdentityChoice] = useState(false)
  const [identityLoading, setIdentityLoading] = useState(false)

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setErrorMessage('')
    setSuccessMessage('')
    setShowIdentityChoice(false)
    setNewUserId(null)

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, email, phone, password }),
      })

      const result: RegisterResponse = await response.json()

      if (!response.ok) {
        setErrorMessage(result.error || 'Registration failed.')
        return
      }

      setSuccessMessage(
        result.message ||
          'Account created successfully. Please verify your email before logging in.'
      )

      setNewUserId(result.userId || null)
      setShowIdentityChoice(true)

      setFullName('')
      setEmail('')
      setPhone('')
      setPassword('')
    } catch {
      setErrorMessage('Unable to complete registration right now.')
    } finally {
      setLoading(false)
    }
  }

  async function handleIdentityChoice(method: 'nin' | 'bvn' | 'skip') {
    if (!newUserId && method !== 'skip') {
      setErrorMessage('User record not found. Please log in after verifying your email.')
      return
    }

    setIdentityLoading(true)
    setErrorMessage('')

    try {
      const response = await fetch('/api/identity/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: newUserId,
          method,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        setErrorMessage(result.error || 'Could not continue verification.')
        return
      }

      router.push(result.next || '/login')
    } catch {
      setErrorMessage('Could not continue identity verification.')
    } finally {
      setIdentityLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <div className="mx-auto flex min-h-screen max-w-7xl items-center justify-center px-4 py-10">
        <div className="grid w-full max-w-6xl overflow-hidden rounded-3xl border border-slate-800 bg-slate-900 shadow-2xl lg:grid-cols-2">
          <div className="hidden lg:flex flex-col justify-between bg-gradient-to-br from-blue-700 via-blue-600 to-slate-950 p-10">
            <div>
              <img
                src="/logo.png"
                alt="Minimal Topup Technologies"
                className="h-16 w-auto object-contain"
              />
              <h1 className="mt-8 text-4xl font-bold leading-tight">
                Create your secure bill payment account
              </h1>
              <p className="mt-4 max-w-md text-base leading-7 text-blue-100">
                Buy airtime, data, electricity, cable TV, and manage your wallet
                from one secure dashboard.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <p className="text-sm leading-6 text-blue-50">
                Email verification is required before login. Identity verification
                with NIN or BVN is optional now and can unlock higher trust limits later.
              </p>
            </div>
          </div>

          <div className="p-6 sm:p-8 lg:p-10">
            <div className="mx-auto w-full max-w-md">
              <div className="mb-8 text-center lg:text-left">
                <div className="flex justify-center lg:hidden">
                  <img
                    src="/logo.png"
                    alt="Minimal Topup Technologies"
                    className="mb-4 h-14 w-auto object-contain"
                  />
                </div>

                <p className="text-sm font-medium uppercase tracking-[0.2em] text-blue-400">
                  Minimal Topup Technologies
                </p>
                <h2 className="mt-2 text-3xl font-bold text-white">
                  Create account
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-400">
                  Register with a valid email address. You must verify your email before login.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-200">
                    Full name
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-200">
                    Email address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-200">
                    Phone number
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="08012345678"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-200">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500"
                  />
                </div>

                {errorMessage ? (
                  <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                    {errorMessage}
                  </div>
                ) : null}

                {successMessage ? (
                  <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
                    {successMessage}
                  </div>
                ) : null}

                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex w-full items-center justify-center rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {loading ? 'Creating account...' : 'Create account'}
                </button>
              </form>

              {showIdentityChoice ? (
                <div className="mt-6 rounded-2xl border border-slate-800 bg-slate-950/60 p-5">
                  <h3 className="text-base font-semibold text-white">
                    Verify identity now
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-slate-400">
                    Choose an optional verification method now, or skip and complete it later.
                  </p>

                  <div className="mt-4 grid gap-3">
                    <button
                      type="button"
                      onClick={() => handleIdentityChoice('nin')}
                      disabled={identityLoading}
                      className="rounded-xl border border-slate-700 px-4 py-3 text-sm font-medium text-slate-100 hover:bg-slate-800 disabled:opacity-60"
                    >
                      {identityLoading ? 'Please wait...' : 'Verify with NIN'}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleIdentityChoice('bvn')}
                      disabled={identityLoading}
                      className="rounded-xl border border-slate-700 px-4 py-3 text-sm font-medium text-slate-100 hover:bg-slate-800 disabled:opacity-60"
                    >
                      {identityLoading ? 'Please wait...' : 'Verify with BVN'}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleIdentityChoice('skip')}
                      disabled={identityLoading}
                      className="rounded-xl bg-slate-800 px-4 py-3 text-sm font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-60"
                    >
                      Skip for now
                    </button>
                  </div>
                </div>
              ) : null}

              <p className="mt-6 text-center text-sm text-slate-400 lg:text-left">
                Already have an account?{' '}
                <Link
                  href="/login"
                  className="font-medium text-blue-400 hover:text-blue-300"
                >
                  Sign in
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}