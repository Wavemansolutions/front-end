'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

type FactorLike = {
  id: string
  factor_type?: string
  status?: string
  friendly_name?: string | null
}

export default function LoginPage() {
  const supabase = createClient()
  const router = useRouter()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [totpCode, setTotpCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [needs2FA, setNeeds2FA] = useState(false)
  const [activeFactor, setActiveFactor] = useState<FactorLike | null>(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      setLoading(true)
      setError('')
      setMessage('')

      const cleanEmail = email.trim().toLowerCase()

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      })

      if (signInError) {
        throw signInError
      }

      const { data: aalData, error: aalError } =
        await supabase.auth.mfa.getAuthenticatorAssuranceLevel()

      if (aalError) {
        throw aalError
      }

      const currentLevel = String(aalData?.currentLevel || 'aal1')
      const nextLevel = String(aalData?.nextLevel || currentLevel)

      if (currentLevel === 'aal1' && nextLevel === 'aal2') {
        const { data: factorsData, error: factorsError } =
          await supabase.auth.mfa.listFactors()

        if (factorsError) {
          throw factorsError
        }

        const verifiedTotpFactor =
          (factorsData?.totp || []).find(
            (factor) => String(factor.status || '').toLowerCase() === 'verified'
          ) || null

        if (verifiedTotpFactor) {
          setActiveFactor(verifiedTotpFactor)
          setNeeds2FA(true)
          setMessage('Enter your Google Authenticator code to finish login.')
          return
        }
      }

      router.replace('/dashboard')
    } catch (err: any) {
      setError(err.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  const handleVerify2FA = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      setLoading(true)
      setError('')
      setMessage('')

      if (!activeFactor?.id) {
        throw new Error('No Google Authenticator factor found for this account.')
      }

      if (!totpCode.trim()) {
        throw new Error('Enter your Google Authenticator code.')
      }

      const { data: challengeData, error: challengeError } =
        await supabase.auth.mfa.challenge({
          factorId: activeFactor.id,
        })

      if (challengeError) {
        throw challengeError
      }

      const { error: verifyError } = await supabase.auth.mfa.verify({
        factorId: activeFactor.id,
        challengeId: challengeData.id,
        code: totpCode.trim(),
      })

      if (verifyError) {
        throw verifyError
      }

      setMessage('Two-step verification successful. Redirecting...')
      router.replace('/dashboard')
    } catch (err: any) {
      setError(err.message || 'Failed to verify Google Authenticator code')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-10 text-white">
      <div className="mx-auto max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl">
        <h1 className="text-2xl font-bold">
          {needs2FA ? 'Verify Google Authenticator' : 'Login'}
        </h1>

        <p className="mt-2 text-sm text-slate-400">
          {needs2FA
            ? 'Enter the 6-digit code from Google Authenticator to complete sign in.'
            : 'Sign in to access your dashboard.'}
        </p>

        {!needs2FA ? (
          <form onSubmit={handlePasswordLogin} className="mt-6 space-y-4">
            <div>
              <label className="mb-2 block text-sm text-slate-300">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 outline-none"
                placeholder="Enter email"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 outline-none"
                placeholder="Enter password"
              />
            </div>

            {error ? (
              <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
                {error}
              </div>
            ) : null}

            {message ? (
              <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-400">
                {message}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-blue-600 px-4 py-3 font-medium hover:bg-blue-700 disabled:opacity-60"
            >
              {loading ? 'Signing in...' : 'Login'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerify2FA} className="mt-6 space-y-4">
            <div>
              <label className="mb-2 block text-sm text-slate-300">
                Google Authenticator Code
              </label>
              <input
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 outline-none"
                placeholder="Enter 6-digit code"
              />
            </div>

            {error ? (
              <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
                {error}
              </div>
            ) : null}

            {message ? (
              <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-400">
                {message}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-blue-600 px-4 py-3 font-medium hover:bg-blue-700 disabled:opacity-60"
            >
              {loading ? 'Verifying...' : 'Verify 2FA'}
            </button>

            <button
              type="button"
              onClick={async () => {
                await supabase.auth.signOut()
                setNeeds2FA(false)
                setActiveFactor(null)
                setTotpCode('')
                setMessage('')
                setError('')
              }}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 font-medium hover:bg-slate-700"
            >
              Cancel
            </button>
          </form>
        )}

        {!needs2FA ? (
          <p className="mt-6 text-sm text-slate-400">
            Don&apos;t have an account?{' '}
            <Link href="/auth/sign-up" className="text-blue-400 hover:underline">
              Create one
            </Link>
          </p>
        ) : null}
      </div>
    </div>
  )
}