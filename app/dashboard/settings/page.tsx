'use client'

import { useEffect, useMemo, useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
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

type FactorLike = {
  id: string
  status?: string
  factor_type?: string
  friendly_name?: string | null
}

type EnrolledFactorResponse = {
  id: string
  factor_type?: string
  status?: string
  friendly_name?: string | null
  totp?: {
    qr_code?: string
    secret?: string
    uri?: string
  }
}

type OpenSection = 'account' | 'security' | 'kyc' | '2fa' | 'support' | 'logout' | null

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

export default function SettingsPage() {
  const supabase = createClient()
  const router = useRouter()

  const [openSection, setOpenSection] = useState<OpenSection>('account')
  const [loading, setLoading] = useState(true)
  const [savingAccount, setSavingAccount] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)
  const [loadingFactors, setLoadingFactors] = useState(false)
  const [enrolling2FA, setEnrolling2FA] = useState(false)
  const [verifying2FA, setVerifying2FA] = useState(false)
  const [disabling2FA, setDisabling2FA] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  const [profile, setProfile] = useState<ProfileRow | null>(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [phone, setPhone] = useState('')
  const [dateOfBirth, setDateOfBirth] = useState('')

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [mfaFactors, setMfaFactors] = useState<FactorLike[]>([])
  const [aalLevel, setAalLevel] = useState('')
  const [pendingTotp, setPendingTotp] = useState<EnrolledFactorResponse | null>(null)
  const [totpCode, setTotpCode] = useState('')

  const displayName = useMemo(() => {
    const value =
      profile?.full_name ||
      `${profile?.first_name || ''} ${profile?.last_name || ''}`.trim() ||
      'User'
    return value
  }, [profile])

  const activeFactor = useMemo(() => {
    return mfaFactors.find((factor) => String(factor.status || '').toLowerCase() === 'verified') || null
  }, [mfaFactors])

  const loadProfile = async () => {
    try {
      setLoading(true)
      setError('')
      setMessage('')

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()

      if (userError || !user) {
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

      const fallbackProfile: ProfileRow = {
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

      const finalProfile = data || fallbackProfile

      setProfile(finalProfile)
      setFirstName(finalProfile.first_name || '')
      setLastName(finalProfile.last_name || '')
      setPhone(finalProfile.phone || '')
      setDateOfBirth(finalProfile.date_of_birth || '')
    } catch (err: any) {
      setError(err.message || 'Failed to load settings')
    } finally {
      setLoading(false)
    }
  }

  const loadMfaState = async () => {
    try {
      setLoadingFactors(true)

      const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
      setAalLevel(String(aalData?.currentLevel || 'aal1'))

      const { data, error } = await supabase.auth.mfa.listFactors()
      if (error) throw error

      const allFactors = [
        ...(data?.totp || []),
        ...(data?.phone || []),
      ] as FactorLike[]

      setMfaFactors(allFactors)
    } catch (err: any) {
      setError(err.message || 'Failed to load two-step authentication state')
    } finally {
      setLoadingFactors(false)
    }
  }

  useEffect(() => {
    void loadProfile()
    void loadMfaState()
  }, [])

  const toggleSection = (section: OpenSection) => {
    setOpenSection((current) => (current === section ? null : section))
    setMessage('')
    setError('')
  }

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      setSavingAccount(true)
      setError('')
      setMessage('')

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()

      if (userError || !user) throw new Error('Please log in again')

      const cleanFirstName = firstName.trim()
      const cleanLastName = lastName.trim()
      const cleanPhone = phone.trim()
      const cleanDob = dateOfBirth.trim()
      const fullName = `${cleanFirstName} ${cleanLastName}`.trim()

      const { error: profileError } = await supabase
        .from('profiles')
        .upsert(
          {
            id: user.id,
            email: user.email || null,
            first_name: cleanFirstName || null,
            last_name: cleanLastName || null,
            full_name: fullName || null,
            phone: cleanPhone || null,
            date_of_birth: cleanDob || null,
            email_verified: Boolean(user.email_confirmed_at),
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'id' }
        )

      if (profileError) throw profileError

      const { error: authUpdateError } = await supabase.auth.updateUser({
        data: {
          first_name: cleanFirstName || null,
          last_name: cleanLastName || null,
          full_name: fullName || null,
          phone: cleanPhone || null,
          date_of_birth: cleanDob || null,
        },
      })

      if (authUpdateError) throw authUpdateError

      setMessage('Account information updated successfully.')
      await loadProfile()
    } catch (err: any) {
      setError(err.message || 'Failed to update account information')
    } finally {
      setSavingAccount(false)
    }
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      setSavingPassword(true)
      setError('')
      setMessage('')

      if (!newPassword || !confirmPassword) {
        throw new Error('Enter your new password and confirm it.')
      }

      if (newPassword !== confirmPassword) {
        throw new Error('New password and confirm password do not match.')
      }

      if (newPassword.length < 6) {
        throw new Error('Password must be at least 6 characters.')
      }

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()

      if (userError || !user?.email) throw new Error('Please log in again')

      if (!currentPassword) {
        throw new Error('Enter your current password.')
      }

      const { error: signInCheckError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: currentPassword,
      })

      if (signInCheckError) {
        throw new Error('Current password is incorrect.')
      }

      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      })

      if (updateError) throw updateError

      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setMessage('Password changed successfully.')
    } catch (err: any) {
      setError(err.message || 'Failed to change password')
    } finally {
      setSavingPassword(false)
    }
  }

  const handleEnroll2FA = async () => {
    try {
      setEnrolling2FA(true)
      setError('')
      setMessage('')

      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        issuer: 'Minimal Topup Technologies',
        friendlyName: 'Google Authenticator',
      })

      if (error) throw error

      setPendingTotp(data as EnrolledFactorResponse)
      setMessage('Scan the QR code with Google Authenticator, then enter the 6-digit code to verify.')
      await loadMfaState()
    } catch (err: any) {
      setError(err.message || 'Failed to start Google Authenticator setup')
    } finally {
      setEnrolling2FA(false)
    }
  }

  const handleVerify2FA = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      setVerifying2FA(true)
      setError('')
      setMessage('')

      if (!pendingTotp?.id) throw new Error('No pending Google Authenticator setup found.')
      if (!totpCode.trim()) throw new Error('Enter the 6-digit Google Authenticator code.')

      const { error } = await supabase.auth.mfa.challengeAndVerify({
        factorId: pendingTotp.id,
        code: totpCode.trim(),
      })

      if (error) throw error

      setTotpCode('')
      setPendingTotp(null)
      setMessage('Google Authenticator enabled successfully.')
      await loadMfaState()
    } catch (err: any) {
      setError(err.message || 'Failed to verify Google Authenticator code')
    } finally {
      setVerifying2FA(false)
    }
  }

  const handleDisable2FA = async () => {
    try {
      if (!activeFactor?.id) throw new Error('No active Google Authenticator factor found.')

      setDisabling2FA(true)
      setError('')
      setMessage('')

      const { error } = await supabase.auth.mfa.unenroll({
        factorId: activeFactor.id,
      })

      if (error) throw error

      setPendingTotp(null)
      setTotpCode('')
      setMessage('Google Authenticator disabled successfully.')
      await loadMfaState()
    } catch (err: any) {
      setError(err.message || 'Failed to disable Google Authenticator')
    } finally {
      setDisabling2FA(false)
    }
  }

  const handleLogout = async () => {
    try {
      setLoggingOut(true)
      setError('')
      setMessage('')

      await supabase.auth.signOut()
      router.replace('/auth/login')
    } catch (err: any) {
      setError(err.message || 'Failed to log out')
    } finally {
      setLoggingOut(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-6 p-4 sm:p-6 md:p-8">
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center text-slate-300">
          Loading settings...
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 p-4 sm:p-6 md:p-8 text-white">
      <div>
        <h1 className="text-3xl font-bold">Settings</h1>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-600 text-xl font-bold">
            {displayName
              .split(' ')
              .filter(Boolean)
              .slice(0, 2)
              .map((part) => part[0]?.toUpperCase())
              .join('') || 'U'}
          </div>

          <div className="min-w-0">
            <p className="text-xl font-semibold">{displayName}</p>
            <p className="break-all text-sm text-slate-400">{profile?.email || '-'}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <span className="rounded-full border border-slate-700 bg-slate-800 px-3 py-1 text-xs text-slate-300">
                Role: {formatRole(profile?.role)}
              </span>
              <span
                className={`rounded-full px-3 py-1 text-xs ${getKycBadgeClass(
                  profile?.identity_verification_status
                )}`}
              >
                KYC: {formatKycStatus(profile?.identity_verification_status)}
              </span>
              <span className="rounded-full border border-slate-700 bg-slate-800 px-3 py-1 text-xs text-slate-300">
                Email: {profile?.email_verified ? 'Verified' : 'Not Verified'}
              </span>
              <span className="rounded-full border border-slate-700 bg-slate-800 px-3 py-1 text-xs text-slate-300">
                Google Authenticator: {activeFactor ? 'Enabled' : 'Disabled'}
              </span>
            </div>
          </div>
        </div>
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

      <div className="space-y-4">
        <SettingsSection
          title="Account"
          subtitle="Update your account details."
          open={openSection === 'account'}
          onClick={() => toggleSection('account')}
        >
          <form onSubmit={handleSaveAccount} className="grid gap-4 md:grid-cols-2">
            <Field label="Email Address">
              <input
                value={profile?.email || ''}
                readOnly
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-slate-400 outline-none"
              />
            </Field>

            <Field label="First Name">
              <input
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 outline-none"
                placeholder="Enter first name"
              />
            </Field>

            <Field label="Last Name">
              <input
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 outline-none"
                placeholder="Enter last name"
              />
            </Field>

            <Field label="Phone Number">
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 outline-none"
                placeholder="Enter phone number"
              />
            </Field>

            <Field label="Date of Birth">
              <input
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 outline-none"
              />
            </Field>

            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={savingAccount}
                className="w-full rounded-lg bg-blue-600 px-4 py-3 font-medium hover:bg-blue-700 disabled:opacity-60"
              >
                {savingAccount ? 'Saving...' : 'Save Account Changes'}
              </button>
            </div>
          </form>
        </SettingsSection>

        <SettingsSection
          title="Security"
          subtitle="Change your password."
          open={openSection === 'security'}
          onClick={() => toggleSection('security')}
        >
          <form onSubmit={handleChangePassword} className="grid gap-4">
            <Field label="Current Password">
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 outline-none"
                placeholder="Enter current password"
              />
            </Field>

            <Field label="New Password">
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 outline-none"
                placeholder="Enter new password"
              />
            </Field>

            <Field label="Confirm New Password">
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 outline-none"
                placeholder="Confirm new password"
              />
            </Field>

            <button
              type="submit"
              disabled={savingPassword}
              className="w-full rounded-lg bg-blue-600 px-4 py-3 font-medium hover:bg-blue-700 disabled:opacity-60"
            >
              {savingPassword ? 'Updating Password...' : 'Change Password'}
            </button>
          </form>
        </SettingsSection>

        <SettingsSection
          title="KYC"
          subtitle="Open your verification page."
          open={openSection === 'kyc'}
          onClick={() => toggleSection('kyc')}
        >
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-700 bg-slate-800 p-4">
              <p className="text-xs uppercase text-slate-500">Current Status</p>
              <div className="mt-2 flex items-center gap-3">
                <span className={`rounded-full px-3 py-1 text-sm ${getKycBadgeClass(profile?.identity_verification_status)}`}>
                  {formatKycStatus(profile?.identity_verification_status)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => router.push('/dashboard/kyc')}
              className="w-full rounded-lg bg-blue-600 px-4 py-3 font-medium hover:bg-blue-700"
            >
              Open KYC Verification
            </button>
          </div>
        </SettingsSection>

        <SettingsSection
          title="Two-Step Authentication"
          subtitle="Use Google Authenticator for stronger login security."
          open={openSection === '2fa'}
          onClick={() => toggleSection('2fa')}
        >
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-700 bg-slate-800 p-4">
              <p className="text-xs uppercase text-slate-500">Authenticator Assurance Level</p>
              <p className="mt-2 text-sm text-slate-300">{aalLevel || 'aal1'}</p>
            </div>

            <div className="rounded-xl border border-slate-700 bg-slate-800 p-4">
              <p className="text-xs uppercase text-slate-500">Current Status</p>
              <p className="mt-2 text-sm text-slate-300">
                {loadingFactors
                  ? 'Checking Google Authenticator...'
                  : activeFactor
                    ? `Enabled (${activeFactor.friendly_name || activeFactor.factor_type || 'Google Authenticator'})`
                    : 'Disabled'}
              </p>
            </div>

            {!activeFactor && !pendingTotp ? (
              <button
                type="button"
                onClick={handleEnroll2FA}
                disabled={enrolling2FA}
                className="w-full rounded-lg bg-blue-600 px-4 py-3 font-medium hover:bg-blue-700 disabled:opacity-60"
              >
                {enrolling2FA ? 'Starting Setup...' : 'Enable Google Authenticator'}
              </button>
            ) : null}

            {pendingTotp ? (
              <div className="space-y-4 rounded-2xl border border-blue-500/20 bg-blue-500/10 p-4">
                <p className="text-sm text-blue-200">
                  Scan this QR code with Google Authenticator, then enter the 6-digit code below.
                </p>

                {pendingTotp.totp?.qr_code ? (
                  <div className="rounded-xl bg-white p-4">
                    <Image
                      src={pendingTotp.totp.qr_code}
                      alt="Google Authenticator QR Code"
                      width={220}
                      height={220}
                      className="mx-auto h-auto w-full max-w-[220px]"
                      unoptimized
                    />
                  </div>
                ) : null}

                {pendingTotp.totp?.secret ? (
                  <div className="rounded-xl border border-slate-700 bg-slate-900 p-4">
                    <p className="text-xs uppercase text-slate-500">Manual Setup Secret</p>
                    <p className="mt-2 break-all font-mono text-sm text-slate-200">
                      {pendingTotp.totp.secret}
                    </p>
                  </div>
                ) : null}

                <form onSubmit={handleVerify2FA} className="space-y-4">
                  <Field label="Google Authenticator Code">
                    <input
                      value={totpCode}
                      onChange={(e) => setTotpCode(e.target.value)}
                      className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 outline-none"
                      placeholder="Enter 6-digit code"
                    />
                  </Field>

                  <button
                    type="submit"
                    disabled={verifying2FA}
                    className="w-full rounded-lg bg-emerald-600 px-4 py-3 font-medium hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {verifying2FA ? 'Verifying...' : 'Verify Google Authenticator'}
                  </button>
                </form>
              </div>
            ) : null}

            {activeFactor ? (
              <button
                type="button"
                onClick={handleDisable2FA}
                disabled={disabling2FA}
                className="w-full rounded-lg bg-red-600 px-4 py-3 font-medium hover:bg-red-700 disabled:opacity-60"
              >
                {disabling2FA ? 'Disabling...' : 'Disable Google Authenticator'}
              </button>
            ) : null}
          </div>
        </SettingsSection>

        <SettingsSection
          title="Support"
          subtitle="Reach our support team through any of these channels."
          open={openSection === 'support'}
          onClick={() => toggleSection('support')}
        >
          <div className="grid gap-3 md:grid-cols-2">
            <a
              href="https://x.com/mtopupng"
              target="_blank"
              rel="noreferrer"
              className="rounded-xl border border-slate-700 bg-slate-800 p-4 transition hover:border-slate-500"
            >
              <p className="font-semibold text-white">Twitter / X</p>
              <p className="mt-1 text-sm text-slate-400">@mtopupng</p>
            </a>

            <a
              href="https://instagram.com/mtopup.ng"
              target="_blank"
              rel="noreferrer"
              className="rounded-xl border border-slate-700 bg-slate-800 p-4 transition hover:border-slate-500"
            >
              <p className="font-semibold text-white">Instagram</p>
              <p className="mt-1 text-sm text-slate-400">@mtopup.ng</p>
            </a>

            <a
              href="https://facebook.com/wavemantelecom"
              target="_blank"
              rel="noreferrer"
              className="rounded-xl border border-slate-700 bg-slate-800 p-4 transition hover:border-slate-500"
            >
              <p className="font-semibold text-white">Facebook</p>
              <p className="mt-1 text-sm text-slate-400">facebook.com/wavemantelecom</p>
            </a>

            <a
              href="https://wa.me/2348000000000"
              target="_blank"
              rel="noreferrer"
              className="rounded-xl border border-slate-700 bg-slate-800 p-4 transition hover:border-slate-500"
            >
              <p className="font-semibold text-white">WhatsApp</p>
              <p className="mt-1 text-sm text-slate-400">+234 800 000 0000</p>
            </a>

            <a
              href="mailto:support@mtopup.com.ng"
              className="rounded-xl border border-slate-700 bg-slate-800 p-4 transition hover:border-slate-500 md:col-span-2"
            >
              <p className="font-semibold text-white">Email Support</p>
              <p className="mt-1 text-sm text-slate-400">support@mtopup.com.ng</p>
            </a>
          </div>
        </SettingsSection>

        <SettingsSection
          title="Log Out"
          subtitle="End your current session securely."
          open={openSection === 'logout'}
          onClick={() => toggleSection('logout')}
        >
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-700 bg-slate-800 p-4 text-sm text-slate-300">
              You will be signed out of this device and redirected to the login page.
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="w-full rounded-lg bg-red-600 px-4 py-3 font-medium hover:bg-red-700 disabled:opacity-60"
            >
              {loggingOut ? 'Logging Out...' : 'Log Out'}
            </button>
          </div>
        </SettingsSection>
      </div>
    </div>
  )
}

function SettingsSection({
  title,
  subtitle,
  open,
  onClick,
  children,
}: {
  title: string
  subtitle: string
  open: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
      <button
        type="button"
        onClick={onClick}
        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
      >
        <div>
          <p className="text-lg font-semibold text-white">{title}</p>
          <p className="mt-1 text-sm text-slate-400">{subtitle}</p>
        </div>
        <span className="text-xl text-slate-400">{open ? '−' : '+'}</span>
      </button>

      {open ? <div className="border-t border-slate-800 px-5 py-5">{children}</div> : null}
    </div>
  )
}

function Field({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div>
      <label className="mb-2 block text-sm text-slate-300">{label}</label>
      {children}
    </div>
  )
}