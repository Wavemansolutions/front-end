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
  const [message, setMessage] = useState('')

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
          .select('identity_verification_status, first_name, last_name, full_name, email, phone')
          .eq('id', user.id)
          .maybeSingle()

        if (error) {
          throw error
        }

        setProfile(
          data || {
            identity_verification_status: 'unverified',
            first_name: (user.user_metadata?.first_name as string) || '',
            last_name: (user.user_metadata?.last_name as string) || '',
            full_name: (user.user_metadata?.full_name as string) || '',
            email: user.email || '',
            phone: (user.user_metadata?.phone as string) || '',
          }
        )
      } catch (error: any) {
        setMessage(error.message || 'Failed to load KYC page')
      } finally {
        setLoading(false)
      }
    }

    void loadProfile()
  }, [supabase])

  const handleStartVerification = async () => {
    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()

      if (userError || !user) {
        throw new Error('Please log in again')
      }

      const { error } = await supabase
        .from('profiles')
        .update({
          identity_verification_status: 'pending',
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id)

      if (error) {
        throw error
      }

      setProfile((prev) =>
        prev
          ? { ...prev, identity_verification_status: 'pending' }
          : prev
      )
      setMessage('KYC request submitted. Your verification status is now pending.')
    } catch (error: any) {
      setMessage(error.message || 'Failed to submit KYC request')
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
        <p className="mt-2 text-slate-400">Review your status and submit your KYC request.</p>
      </div>

      {message ? (
        <div className="rounded-lg border border-blue-500/20 bg-blue-500/10 px-4 py-3 text-sm text-blue-300">
          {message}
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

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
            <h2 className="text-lg font-semibold">Submit KYC</h2>
            <p className="mt-2 text-sm text-slate-400">
              Click the button below to mark your KYC as pending review.
            </p>

            <button
              type="button"
              onClick={handleStartVerification}
              className="mt-4 w-full rounded-lg bg-blue-600 px-4 py-3 font-medium hover:bg-blue-700"
            >
              Submit KYC Request
            </button>

            <button
              type="button"
              onClick={() => router.push('/dashboard/settings')}
              className="mt-3 w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 font-medium hover:bg-slate-700"
            >
              Back to Settings
            </button>
          </div>
        </>
      )}
    </div>
  )
}