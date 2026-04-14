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

export default function SettingsPage() {
  const supabase = createClient()

  const [profile, setProfile] = useState<ProfileRow | null>(null)
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [phone, setPhone] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [dateOfBirth, setDateOfBirth] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const loadProfile = async () => {
    try {
      setLoading(true)
      setError('')
      setMessage('')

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

      if (profileError) {
        throw profileError
      }

      const fallbackProfile: ProfileRow = {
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

      const finalProfile = data || fallbackProfile

      setProfile(finalProfile)
      setFirstName(finalProfile.first_name || '')
      setLastName(finalProfile.last_name || '')
      setPhone(finalProfile.phone || '')
      setCompanyName(finalProfile.company_name || '')
      setDateOfBirth(finalProfile.date_of_birth || '')

      if (!data) {
        await supabase.from('profiles').upsert(
          {
            id: user.id,
            email: user.email || null,
            first_name: fallbackProfile.first_name || null,
            last_name: fallbackProfile.last_name || null,
            full_name:
              fallbackProfile.full_name ||
              `${fallbackProfile.first_name || ''} ${fallbackProfile.last_name || ''}`.trim() ||
              null,
            phone: fallbackProfile.phone || null,
            company_name: fallbackProfile.company_name || null,
            date_of_birth: fallbackProfile.date_of_birth || null,
            email_verified: Boolean(user.email_confirmed_at),
            role: 'user',
            identity_verification_status: 'unverified',
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'id' }
        )
      }

      await supabase.from('wallets').upsert(
        {
          user_id: user.id,
          balance: 0,
          currency: 'NGN',
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' }
      )
    } catch (err: any) {
      setError(err.message || 'Failed to load profile')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadProfile()
  }, [])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      setSaving(true)
      setError('')
      setMessage('')

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser()

      if (authError || !user) {
        throw new Error('Please log in again')
      }

      const cleanFirstName = firstName.trim()
      const cleanLastName = lastName.trim()
      const cleanPhone = phone.trim()
      const cleanCompanyName = companyName.trim()
      const cleanDob = dateOfBirth.trim()
      const fullName = `${cleanFirstName} ${cleanLastName}`.trim()

      const { error: updateError } = await supabase
        .from('profiles')
        .upsert(
          {
            id: user.id,
            email: user.email || null,
            first_name: cleanFirstName || null,
            last_name: cleanLastName || null,
            full_name: fullName || null,
            phone: cleanPhone || null,
            company_name: cleanCompanyName || null,
            date_of_birth: cleanDob || null,
            email_verified: Boolean(user.email_confirmed_at),
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'id' }
        )

      if (updateError) {
        throw updateError
      }

      await supabase.auth.updateUser({
        data: {
          first_name: cleanFirstName || null,
          last_name: cleanLastName || null,
          full_name: fullName || null,
          phone: cleanPhone || null,
          company_name: cleanCompanyName || null,
          date_of_birth: cleanDob || null,
        },
      })

      setMessage('Profile updated successfully')
      await loadProfile()
    } catch (err: any) {
      setError(err.message || 'Failed to update profile')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-6 p-4 sm:p-6 md:p-8">
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center text-slate-300">
          Loading profile...
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 p-4 sm:p-6 md:p-8 text-white">
      <div>
        <h1 className="text-3xl font-bold">Account Settings</h1>
        <p className="mt-2 text-slate-400">Manage your real profile information.</p>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
        <div className="mb-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
            <p className="text-xs uppercase text-slate-500">Email</p>
            <p className="mt-2 font-medium">{profile?.email || '-'}</p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
            <p className="text-xs uppercase text-slate-500">Role</p>
            <p className="mt-2 font-medium">{profile?.role || 'user'}</p>
          </div>
        </div>

        <form onSubmit={handleSave} className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm text-slate-300">First Name</label>
            <input
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-slate-300">Last Name</label>
            <input
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-slate-300">Phone Number</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-slate-300">Company Name</label>
            <input
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-slate-300">Date of Birth</label>
            <input
              type="date"
              value={dateOfBirth}
              onChange={(e) => setDateOfBirth(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 outline-none"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-lg bg-blue-600 px-4 py-3 font-medium hover:bg-blue-700 disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>

        {error ? (
          <div className="mt-4 rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
            {error}
          </div>
        ) : null}

        {message ? (
          <div className="mt-4 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-400">
            {message}
          </div>
        ) : null}
      </div>
    </div>
  )
}