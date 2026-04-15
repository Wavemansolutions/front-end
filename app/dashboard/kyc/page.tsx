'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import ServiceBackButton from '@/components/dashboard/service-back-button'

type ProfileRow = {
  identity_verification_status: string | null
  first_name: string | null
  last_name: string | null
  full_name: string | null
  email: string | null
  phone: string | null
  nin: string | null
  bvn: string | null
}

function formatKycStatus(value?: string | null) {
  const normalized = String(value || 'unverified').toLowerCase()
  if (normalized === 'verified') return 'Verified'
  if (normalized === 'pending') return 'Pending Review'
  if (normalized === 'rejected') return 'Rejected'
  return 'Unverified'
}

function getKycBadgeClass(value?: string | null) {
  const normalized = String(value || 'unverified').toLowerCase()
  if (normalized === 'verified') {
    return 'border border-emerald-500/20 bg-emerald-500/10 text-emerald-400'
  }
  if (normalized === 'pending') {
    return 'border border-yellow-500/20 bg-yellow-500/10 text-yellow-400'
  }
  if (normalized === 'rejected') {
    return 'border border-red-500/20 bg-red-500/10 text-red-400'
  }
  return 'border border-slate-500/20 bg-slate-500/10 text-slate-300'
}

export default function KycPage() {
  const supabase = createClient()
  const router = useRouter()

  const [profile, setProfile] = useState<ProfileRow | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [nin, setNin] = useState('')
  const [bvn, setBvn] = useState('')

  useEffect(() => {
    const loadProfile = async () => {
      try {
        setLoading(true)

        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser()

        if (userError || !user) {
          throw new Error('Please log in again')
        }

        const { data, error } = await supabase
          .from('profiles')
          .select('identity_verification_status, first_name, last_name, full_name, email, phone, nin, bvn')
          .eq('id', user.id)
          .maybeSingle()

        if (error) {
          throw error
        }

        const finalProfile =
          data || {
            identity_verification_status: 'unverified',
            first_name: (user.user_metadata?.first_name as string) || '',
            last_name: (user.user_metadata?.last_name as string) || '',
            full_name: (user.user_metadata?.full_name as string) || '',
            email: user.email || '',
            phone: (user.user_metadata?.phone as string) || '',
            nin: '',
            bvn: '',
          }

        setProfile(finalProfile)
        setNin(finalProfile.nin || '')
        setBvn(finalProfile.bvn || '')
      } catch (error: any) {
        setError(error.message || 'Failed to load KYC page')
      } finally {
        setLoading(false)
      }
    }

    void loadProfile()
  }, [supabase])

  const handleSubmitKyc = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      setSaving(true)
      setMessage('')
      setError('')

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()

      if (userError || !user) {
        throw new Error('Please log in again')
      }

      const cleanNin = nin.trim()
      const cleanBvn = bvn.trim()

      if (!cleanNin && !cleanBvn) {
        throw new Error('Enter your NIN or BVN.')
      }

      if (cleanNin && cleanNin.length !== 11) {
        throw new Error('NIN must be 11 digits.')
      }

      if (cleanBvn && cleanBvn.length !== 11) {
        throw new Error('BVN must be 11 digits.')
      }

      const { error } = await supabase
        .from('profiles')
        .update({
          nin: cleanNin || null,
          bvn: cleanBvn || null,
          identity_verification_status: 'pending',
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id)

      if (error) {
        throw error
      }

      setProfile((prev) =>
        prev
          ? {
              ...prev,
              nin: cleanNin || null,
              bvn: cleanBvn || null,
              identity_verification_status: 'pending',
            }
          : prev
      )

      setMessage('KYC submitted successfully. Your verification status is now pending review.')
    } catch (error: any) {
      setError(error.message || 'Failed to submit KYC request')
    } finally {
      setSaving(false)
    }
  }

  const displayName =
    profile?.full_name ||
    `${profile?.first_name || ''} ${profile?.last_name || ''}`.trim() ||
    'User'

  return (
    <div className="space-y-6 p-4 sm:p-6 md:p-8 text-white">
      <ServiceBackButton />

      <div>
        <h1 className="text-3xl font-bold">KYC Verification</h1>
        <p className="mt-2 text-slate-400">Submit your NIN or BVN for account verification.</p>
      </div>

      {message ? (
        <div className="rounded-lg border border-blue-500/20 bg-blue-500/10 px-4 py-3 text-sm text-blue-300">
          {message}
        </div>
      ) : null}

      {error ? (
        <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center text-slate-300">
          Loading KYC...
        </div>
      ) : (
        <>
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
                <p className="text-xs uppercase text-slate-500">Full Name</p>
                <p className="mt-2 font-medium">{displayName}</p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
                <p className="text-xs uppercase text-slate-500">Email</p>
                <p className="mt-2 font-medium">{profile?.email || '-'}</p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
                <p className="text-xs uppercase text-slate-500">Phone</p>
                <p className="mt-2 font-medium">{profile?.phone || '-'}</p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
                <p className="text-xs uppercase text-slate-500">Status</p>
                <div className="mt-2">
                  <span className={`rounded-full px-3 py-1 text-sm ${getKycBadgeClass(profile?.identity_verification_status)}`}>
                    {formatKycStatus(profile?.identity_verification_status)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmitKyc} className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
            <h2 className="text-lg font-semibold">Submit KYC Details</h2>
            <p className="mt-2 text-sm text-slate-400">
              Provide your NIN or BVN. You can submit one or both.
            </p>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm text-slate-300">NIN</label>
                <input
                  value={nin}
                  onChange={(e) => setNin(e.target.value.replace(/\D/g, '').slice(0, 11))}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 outline-none"
                  placeholder="Enter 11-digit NIN"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-slate-300">BVN</label>
                <input
                  value={bvn}
                  onChange={(e) => setBvn(e.target.value.replace(/\D/g, '').slice(0, 11))}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 outline-none"
                  placeholder="Enter 11-digit BVN"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="mt-4 w-full rounded-lg bg-blue-600 px-4 py-3 font-medium hover:bg-blue-700 disabled:opacity-60"
            >
              {saving ? 'Submitting...' : 'Submit KYC'}
            </button>

            <button
              type="button"
              onClick={() => router.push('/dashboard/settings')}
              className="mt-3 w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 font-medium hover:bg-slate-700"
            >
              Back to Settings
            </button>
          </form>
        </>
      )}
    </div>
  )
}