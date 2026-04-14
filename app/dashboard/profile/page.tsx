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
  company_name: string | null
  date_of_birth: string | null
  role: string | null
  email_verified: boolean | null
  identity_verification_status: string | null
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
            'id, email, first_name, last_name, full_name, phone, company_name, date_of_birth, role, email_verified, identity_verification_status'
          )
          .eq('id', user.id)
          .maybeSingle()

        if (profileError) throw profileError

        setProfile(
          data || {
            id: user.id,
            email: user.email || null,
            first_name: (user.user_metadata?.first_name as string) || '',
            last_name: (user.user_metadata?.last_name as string) || '',
            full_name: (user.user_metadata?.full_name as string) || '',
            phone: (user.user_metadata?.phone as string) || '',
            company_name: (user.user_metadata?.company_name as string) || '',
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
  }, [])

  if (loading) {
    return <div className="p-8 text-white">Loading profile...</div>
  }

  if (error) {
    return <div className="p-8 text-red-400">{error}</div>
  }

  return (
    <div className="space-y-6 p-4 sm:p-6 md:p-8 text-white">
      <div>
        <h1 className="text-3xl font-bold">Profile</h1>
        <p className="mt-2 text-slate-400">Your saved registration details.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <InfoCard label="Full Name" value={profile?.full_name || '-'} />
        <InfoCard label="Email" value={profile?.email || '-'} />
        <InfoCard label="Phone" value={profile?.phone || '-'} />
        <InfoCard label="Company Name" value={profile?.company_name || '-'} />
        <InfoCard label="Date of Birth" value={profile?.date_of_birth || '-'} />
        <InfoCard label="Role" value={profile?.role || 'user'} />
        <InfoCard
          label="Email Verified"
          value={profile?.email_verified ? 'Yes' : 'No'}
        />
        <InfoCard
          label="Identity Status"
          value={profile?.identity_verification_status || 'unverified'}
        />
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