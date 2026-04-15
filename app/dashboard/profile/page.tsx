'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type ProfileRow = {
  id: string
  email: string | null
  first_name: string | null
  last_name: string | null
  full_name: string | null
  phone: string | null
  date_of_birth: string | null
  role: string | null
  email_verified: boolean | null
  identity_verification_status: string | null
}

function formatRole(value?: string | null) {
  return String(value || 'user')
    .replace(/[_-]/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase())
}

function formatKycStatus(value?: string | null) {
  const normalized = String(value || 'unverified').toLowerCase()
  if (normalized === 'verified') return 'Verified'
  if (normalized === 'pending') return 'Pending Review'
  if (normalized === 'rejected') return 'Rejected'
  return 'Unverified'
}

export default function ProfilePage() {
  const supabase = createClient()
  const [profile, setProfile] = useState<ProfileRow | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const loadProfile = async () => {
      try {
        setLoading(true)
        setError('')

        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser()

        if (authError || !user) {
          throw new Error('Please log in again')
        }

        const { data, error: profileError } = await supabase
          .from('profiles')
          .select(
            'id, email, first_name, last_name, full_name, phone, date_of_birth, role, email_verified, identity_verification_status'
          )
          .eq('id', user.id)
          .maybeSingle()

        if (profileError) {
          throw profileError
        }

        setProfile(
          data || {
            id: user.id,
            email: user.email || null,
            first_name: (user.user_metadata?.first_name as string) || '',
            last_name: (user.user_metadata?.last_name as string) || '',
            full_name: (user.user_metadata?.full_name as string) || '',
            phone: (user.user_metadata?.phone as string) || '',
            date_of_birth: (user.user_metadata?.date_of_birth as string) || '',
            role: 'user',
            email_verified: Boolean(user.email_confirmed_at),
            identity_verification_status: 'unverified',
          }
        )
      } catch (err: any) {
        setError(err.message || 'Failed to load profile')
      } finally {
        setLoading(false)
      }
    }

    void loadProfile()
  }, [supabase])

  if (loading) {
    return (
      <div className="space-y-6 p-4 sm:p-6 md:p-8 text-white">
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center text-slate-300">
          Loading profile...
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="space-y-6 p-4 sm:p-6 md:p-8 text-white">
        <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-red-400">
          {error}
        </div>
      </div>
    )
  }

  const displayName =
    profile?.full_name ||
    `${profile?.first_name || ''} ${profile?.last_name || ''}`.trim() ||
    'User'

  return (
    <div className="space-y-6 p-4 sm:p-6 md:p-8 text-white">
      <div>
        <h1 className="text-3xl font-bold">Profile</h1>
        <p className="mt-2 text-slate-400">Your saved personal account details.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <InfoCard label="Full Name" value={displayName} />
        <InfoCard label="Email" value={profile?.email || '-'} />
        <InfoCard label="Phone" value={profile?.phone || '-'} />
        <InfoCard label="Date of Birth" value={profile?.date_of_birth || '-'} />
        <InfoCard label="Role" value={formatRole(profile?.role)} />
        <InfoCard label="Email Verified" value={profile?.email_verified ? 'Yes' : 'No'} />
        <InfoCard label="KYC Status" value={formatKycStatus(profile?.identity_verification_status)} />
      </div>
    </div>
  )
}

function InfoCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
      <p className="text-xs uppercase text-slate-500">{label}</p>
      <p className="mt-2 text-lg font-medium">{value}</p>
    </div>
  )
}