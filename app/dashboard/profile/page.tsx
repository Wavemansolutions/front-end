'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type ProfileRow = {
  id: string
  email?: string | null
  full_name?: string | null
  company_name?: string | null
  phone?: string | null
  avatar_url?: string | null
}

export default function DashboardProfilePage() {
  const supabase = createClient()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [userId, setUserId] = useState('')
  const [email, setEmail] = useState('')
  const [fullName, setFullName] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [phone, setPhone] = useState('')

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
          .select('id, email, full_name, company_name, phone, avatar_url')
          .eq('id', user.id)
          .maybeSingle()

        if (profileError) {
          setMessage(profileError.message)
          return
        }

        if (profile) {
          const row = profile as ProfileRow
          setFullName(row.full_name || '')
          setCompanyName(row.company_name || '')
          setPhone(row.phone || '')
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
        full_name: fullName.trim(),
        company_name: companyName.trim(),
        phone: phone.trim(),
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
        <p className="text-slate-400 mt-2">Manage your account details</p>
      </div>

      {message ? (
        <div className="mb-4 rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-sm text-slate-200">
          {message}
        </div>
      ) : null}

      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6 space-y-5">
        <div>
          <label className="block text-sm text-slate-300 mb-2">Email</label>
          <input
            type="email"
            value={email}
            disabled
            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-slate-400 outline-none"
          />
        </div>

        <div>
          <label className="block text-sm text-slate-300 mb-2">Full Name</label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none"
            placeholder="Enter full name"
          />
        </div>

        <div>
          <label className="block text-sm text-slate-300 mb-2">Company Name</label>
          <input
            type="text"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none"
            placeholder="Enter company name"
          />
        </div>

        <div>
          <label className="block text-sm text-slate-300 mb-2">Phone Number</label>
          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none"
            placeholder="Enter phone number"
          />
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