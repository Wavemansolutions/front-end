'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type ProfileRow = {
  id: string
  email?: string | null
  first_name?: string | null
  last_name?: string | null
  full_name?: string | null
  company_name?: string | null
  phone?: string | null
  date_of_birth?: string | null
  identity_verification_status?: string | null
  email_verified?: boolean | null
  avatar_url?: string | null
}

export default function DashboardProfilePage() {
  const supabase = createClient()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [userId, setUserId] = useState('')
  const [email, setEmail] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [fullName, setFullName] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [phone, setPhone] = useState('')
  const [dateOfBirth, setDateOfBirth] = useState('')
  const [identityStatus, setIdentityStatus] = useState('unverified')
  const [emailVerified, setEmailVerified] = useState(false)

  useEffect(() => {
    const loadProfile = async () => {
      try {
        setLoading(true)
        setMessage('')

        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser()

        if (userError || !user) {
          setMessage('Unable to load user profile')
          return
        }

        setUserId(user.id)
        setEmail(user.email || '')

        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select(
            'id, email, first_name, last_name, full_name, company_name, phone, date_of_birth, identity_verification_status, email_verified, avatar_url'
          )
          .eq('id', user.id)
          .maybeSingle()

        if (profileError) {
          setMessage(profileError.message)
          return
        }

        if (profile) {
          const row = profile as ProfileRow
          setFirstName(row.first_name || '')
          setLastName(row.last_name || '')
          setFullName(row.full_name || '')
          setCompanyName(row.company_name || '')
          setPhone(row.phone || '')
          setDateOfBirth(row.date_of_birth || '')
          setIdentityStatus(row.identity_verification_status || 'unverified')
          setEmailVerified(Boolean(row.email_verified))
          setEmail(row.email || user.email || '')
        }
      } catch (error: any) {
        setMessage(error.message || 'Failed to load profile')
      } finally {
        setLoading(false)
      }
    }

    loadProfile()
  }, [supabase])

  useEffect(() => {
    setFullName(`${firstName} ${lastName}`.trim())
  }, [firstName, lastName])

  const saveProfile = async () => {
    try {
      setSaving(true)
      setMessage('')

      if (!userId) {
        throw new Error('User not found')
      }

      const payload = {
        id: userId,
        email: email.trim(),
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        full_name: `${firstName} ${lastName}`.trim(),
        company_name: companyName.trim(),
        phone: phone.trim(),
        date_of_birth: dateOfBirth || null,
      }

      const { error } = await supabase.from('profiles').upsert(payload, { onConflict: 'id' })

      if (error) {
        throw new Error(error.message)
      }

      setMessage('Profile updated successfully')
    } catch (error: any) {
      setMessage(error.message || 'Failed to save profile')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="text-slate-300">Loading profile...</div>
  }

  return (
    <div className="max-w-3xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white">Profile</h1>
        <p className="mt-2 text-slate-400">Manage your account details</p>
      </div>

      {message ? (
        <div className="mb-4 rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-sm text-slate-200">
          {message}
        </div>
      ) : null}

      <div className="mb-4 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
          <p className="text-xs uppercase tracking-wide text-slate-400">Email verification</p>
          <p className="mt-2 text-sm font-medium text-white">
            {emailVerified ? 'Verified' : 'Not verified'}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
          <p className="text-xs uppercase tracking-wide text-slate-400">Identity status</p>
          <p className="mt-2 text-sm font-medium capitalize text-white">{identityStatus}</p>
        </div>
      </div>

      <div className="space-y-5 rounded-2xl border border-slate-800 bg-slate-900 p-6">
        <div>
          <label className="mb-2 block text-sm text-slate-300">Email</label>
          <input
            type="email"
            value={email}
            disabled
            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-slate-400 outline-none"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm text-slate-300">First name</label>
            <input
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none"
              placeholder="Enter first name"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-slate-300">Last name</label>
            <input
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none"
              placeholder="Enter last name"
            />
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm text-slate-300">Full name</label>
          <input
            type="text"
            value={fullName}
            disabled
            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-slate-400 outline-none"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm text-slate-300">Company Name</label>
          <input
            type="text"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none"
            placeholder="Enter company name"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm text-slate-300">Phone Number</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none"
              placeholder="Enter phone number"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-slate-300">Date of birth</label>
            <input
              type="date"
              value={dateOfBirth}
              onChange={(e) => setDateOfBirth(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none"
            />
          </div>
        </div>

        <button
          onClick={saveProfile}
          disabled={saving}
          className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-5 py-3 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Save Profile'}
        </button>
      </div>
    </div>
  )
}
