'use client'

import { useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type AdminApiUser = {
  id: string
  email: string | null
  phone: string | null
  first_name: string | null
  last_name: string | null
  full_name: string | null
  role: string
  email_verified: boolean
  identity_verification_status: string
  created_at: string | null
  last_sign_in_at: string | null
  wallet: {
    id: string | null
    balance: number
    currency: string
    created_at: string | null
    updated_at: string | null
  }
}

function formatDate(value?: string | null) {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '-'
  return date.toLocaleString()
}

function formatMoney(amount?: number | null, currency?: string | null) {
  const value = Number(amount || 0)
  if ((currency || 'NGN').toUpperCase() === 'NGN') {
    return `₦${value.toLocaleString()}`
  }
  return `${currency || 'NGN'} ${value.toLocaleString()}`
}

function titleCase(value?: string | null) {
  return String(value || '')
    .replace(/[_-]/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase())
}

export default function AdminUsersPage() {
  const supabase = createClient()

  const [users, setUsers] = useState<AdminApiUser[]>([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | 'admins' | 'verified' | 'unverified'>('all')
  const [selectedUser, setSelectedUser] = useState<AdminApiUser | null>(null)

  const fetchUsers = async () => {
    try {
      setLoading(true)
      setMessage('')

      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession()

      if (sessionError || !session?.access_token) {
        throw new Error('Your session has expired. Please log in again.')
      }

      const res = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/admin/users`,
        {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        }
      )

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Failed to load users')
      }

      setUsers(Array.isArray(data.users) ? data.users : [])
    } catch (error: any) {
      setMessage(error.message || 'Failed to load onboarded users')
      setUsers([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void fetchUsers()
  }, [])

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase()

    return users.filter((user) => {
      const matchesSearch =
        q === '' ||
        String(user.full_name || '').toLowerCase().includes(q) ||
        String(user.email || '').toLowerCase().includes(q) ||
        String(user.phone || '').toLowerCase().includes(q) ||
        String(user.id || '').toLowerCase().includes(q)

      const matchesFilter =
        filter === 'all'
          ? true
          : filter === 'admins'
            ? ['admin', 'super_admin', 'superadmin'].includes(String(user.role || '').toLowerCase())
            : filter === 'verified'
              ? Boolean(user.email_verified)
              : !Boolean(user.email_verified)

      return matchesSearch && matchesFilter
    })
  }, [users, search, filter])

  const totalUsers = users.length
  const adminUsers = users.filter((user) =>
    ['admin', 'super_admin', 'superadmin'].includes(String(user.role || '').toLowerCase())
  ).length
  const verifiedUsers = users.filter((user) => Boolean(user.email_verified)).length
  const totalWalletBalance = users.reduce((sum, user) => sum + Number(user.wallet?.balance || 0), 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Users</h1>
          <p className="mt-2 text-muted-foreground">
            View all onboarded users from Supabase Auth, profiles, and wallets.
          </p>
        </div>

        <button
          onClick={() => void fetchUsers()}
          className="inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Refresh Users
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-border bg-card p-5">
          <p className="text-sm text-muted-foreground">Total Users</p>
          <p className="mt-2 text-3xl font-bold text-foreground">{totalUsers}</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <p className="text-sm text-muted-foreground">Verified Emails</p>
          <p className="mt-2 text-3xl font-bold text-foreground">{verifiedUsers}</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <p className="text-sm text-muted-foreground">Admin Users</p>
          <p className="mt-2 text-3xl font-bold text-foreground">{adminUsers}</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <p className="text-sm text-muted-foreground">Total Wallet Balance</p>
          <p className="mt-2 text-3xl font-bold text-foreground">₦{totalWalletBalance.toLocaleString()}</p>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-4">
        <div className="grid gap-3 md:grid-cols-3">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, phone or user ID"
            className="w-full rounded-lg border border-border bg-background px-4 py-3 text-foreground outline-none"
          />

          <select
            value={filter}
            onChange={(e) =>
              setFilter(e.target.value as 'all' | 'admins' | 'verified' | 'unverified')
            }
            className="w-full rounded-lg border border-border bg-background px-4 py-3 text-foreground outline-none"
          >
            <option value="all">All Users</option>
            <option value="admins">Admins Only</option>
            <option value="verified">Verified Emails</option>
            <option value="unverified">Unverified Emails</option>
          </select>

          <div className="flex items-center rounded-lg border border-border bg-background px-4 py-3 text-sm text-muted-foreground">
            Showing {filteredUsers.length} of {users.length} users
          </div>
        </div>
      </div>

      {message ? (
        <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {message}
        </div>
      ) : null}

      {loading ? (
        <div className="rounded-2xl border border-border bg-card p-8 text-center text-muted-foreground">
          Loading onboarded users...
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-8 text-center text-muted-foreground">
          No users found.
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-sm">
              <thead className="border-b border-border bg-muted/50">
                <tr>
                  <th className="px-6 py-4 text-left font-semibold text-foreground">User</th>
                  <th className="px-6 py-4 text-left font-semibold text-foreground">Phone</th>
                  <th className="px-6 py-4 text-left font-semibold text-foreground">Wallet</th>
                  <th className="px-6 py-4 text-left font-semibold text-foreground">Email Status</th>
                  <th className="px-6 py-4 text-left font-semibold text-foreground">Identity</th>
                  <th className="px-6 py-4 text-left font-semibold text-foreground">Role</th>
                  <th className="px-6 py-4 text-left font-semibold text-foreground">Joined</th>
                  <th className="px-6 py-4 text-left font-semibold text-foreground">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-muted/40">
                    <td className="px-6 py-4 align-top">
                      <div className="space-y-1">
                        <p className="font-semibold text-foreground">
                          {user.full_name || [user.first_name, user.last_name].filter(Boolean).join(' ') || 'Unnamed User'}
                        </p>
                        <p className="text-muted-foreground">{user.email || 'No email'}</p>
                        <p className="text-xs text-muted-foreground break-all">ID: {user.id}</p>
                      </div>
                    </td>

                    <td className="px-6 py-4 text-foreground">
                      {user.phone || <span className="text-muted-foreground">-</span>}
                    </td>

                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        <p className="font-semibold text-foreground">
                          {formatMoney(user.wallet?.balance, user.wallet?.currency)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Updated: {formatDate(user.wallet?.updated_at)}
                        </p>
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                          user.email_verified
                            ? 'bg-green-100 text-green-700'
                            : 'bg-yellow-100 text-yellow-700'
                        }`}
                      >
                        {user.email_verified ? 'Verified' : 'Not Verified'}
                      </span>
                    </td>

                    <td className="px-6 py-4">
                      <span className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                        {titleCase(user.identity_verification_status || 'unverified')}
                      </span>
                    </td>

                    <td className="px-6 py-4">
                      {['admin', 'super_admin', 'superadmin'].includes(String(user.role || '').toLowerCase()) ? (
                        <span className="inline-flex rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-700">
                          {titleCase(user.role)}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">User</span>
                      )}
                    </td>

                    <td className="px-6 py-4 text-muted-foreground">{formatDate(user.created_at)}</td>

                    <td className="px-6 py-4">
                      <button
                        onClick={() => setSelectedUser(user)}
                        className="rounded-lg bg-primary px-3 py-2 text-xs font-medium text-primary-foreground hover:bg-primary/90"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedUser ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-3xl rounded-2xl border border-border bg-background p-6 shadow-2xl">
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-foreground">
                  {selectedUser.full_name || 'User Details'}
                </h2>
                <p className="mt-1 text-muted-foreground">{selectedUser.email || 'No email address'}</p>
              </div>

              <button
                onClick={() => setSelectedUser(null)}
                className="rounded-lg border border-border px-4 py-2 text-sm text-foreground hover:bg-muted"
              >
                Close
              </button>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <DetailCard label="User ID" value={selectedUser.id} mono />
              <DetailCard label="Full Name" value={selectedUser.full_name || '-'} />
              <DetailCard label="First Name" value={selectedUser.first_name || '-'} />
              <DetailCard label="Last Name" value={selectedUser.last_name || '-'} />
              <DetailCard label="Email" value={selectedUser.email || '-'} />
              <DetailCard label="Phone" value={selectedUser.phone || '-'} />
              <DetailCard label="Email Verification" value={selectedUser.email_verified ? 'Verified' : 'Not Verified'} />
              <DetailCard label="Identity Status" value={titleCase(selectedUser.identity_verification_status || 'unverified')} />
              <DetailCard label="Wallet Balance" value={formatMoney(selectedUser.wallet?.balance, selectedUser.wallet?.currency)} />
              <DetailCard label="Role" value={titleCase(selectedUser.role || 'user')} />
              <DetailCard label="Joined" value={formatDate(selectedUser.created_at)} />
              <DetailCard label="Last Sign In" value={formatDate(selectedUser.last_sign_in_at)} />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

function DetailCard({
  label,
  value,
  mono = false,
}: {
  label: string
  value: string
  mono?: boolean
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={`mt-2 text-sm text-foreground ${mono ? 'break-all font-mono' : 'font-medium'}`}>
        {value}
      </p>
    </div>
  )
}