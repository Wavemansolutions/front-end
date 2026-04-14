'use client'

import { useEffect, useMemo, useState } from 'react'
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
  created_at?: string | null
}

type WalletRow = {
  user_id: string
  balance?: number | null
  currency?: string | null
  updated_at?: string | null
}

type AdminRoleRow = {
  user_id: string
  role: 'super_admin' | 'admin' | 'moderator' | string
}

type UserRow = {
  id: string
  email: string
  firstName: string
  lastName: string
  fullName: string
  companyName: string
  phone: string
  dateOfBirth: string
  identityStatus: string
  emailVerified: boolean
  createdAt: string
  walletBalance: number
  walletCurrency: string
  walletUpdatedAt: string
  adminRole: string
  isAdmin: boolean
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

  return `${(currency || 'NGN').toUpperCase()} ${value.toLocaleString()}`
}

function titleCase(value?: string | null) {
  return String(value || '')
    .replace(/[_-]/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase())
}

function safeString(value?: string | null) {
  return String(value || '').trim()
}

export default function AdminUsersPage() {
  const supabase = createClient()

  const [users, setUsers] = useState<UserRow[]>([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | 'verified' | 'unverified' | 'admins'>('all')
  const [selectedUser, setSelectedUser] = useState<UserRow | null>(null)

  const fetchUsers = async () => {
    try {
      setLoading(true)
      setMessage('')

      const [
        { data: profiles, error: profilesError },
        { data: wallets, error: walletsError },
        { data: adminRoles, error: adminRolesError },
      ] = await Promise.all([
        supabase
          .from('profiles')
          .select(
            'id, email, first_name, last_name, full_name, company_name, phone, date_of_birth, identity_verification_status, email_verified, created_at'
          )
          .order('created_at', { ascending: false }),
        supabase
          .from('wallets')
          .select('user_id, balance, currency, updated_at'),
        supabase
          .from('admin_roles')
          .select('user_id, role'),
      ])

      if (profilesError) throw profilesError
      if (walletsError) throw walletsError
      if (adminRolesError) throw adminRolesError

      const walletMap = new Map<string, WalletRow>()
      for (const wallet of (wallets || []) as WalletRow[]) {
        walletMap.set(wallet.user_id, wallet)
      }

      const adminMap = new Map<string, AdminRoleRow>()
      for (const admin of (adminRoles || []) as AdminRoleRow[]) {
        adminMap.set(admin.user_id, admin)
      }

      const rows: UserRow[] = ((profiles || []) as ProfileRow[]).map((profile) => {
        const wallet = walletMap.get(profile.id)
        const admin = adminMap.get(profile.id)

        const firstName = safeString(profile.first_name)
        const lastName = safeString(profile.last_name)
        const fullName =
          safeString(profile.full_name) ||
          `${firstName} ${lastName}`.trim() ||
          profile.email ||
          'Unnamed User'

        return {
          id: profile.id,
          email: safeString(profile.email),
          firstName,
          lastName,
          fullName,
          companyName: safeString(profile.company_name),
          phone: safeString(profile.phone),
          dateOfBirth: safeString(profile.date_of_birth),
          identityStatus: safeString(profile.identity_verification_status) || 'unverified',
          emailVerified: Boolean(profile.email_verified),
          createdAt: safeString(profile.created_at),
          walletBalance: Number(wallet?.balance || 0),
          walletCurrency: safeString(wallet?.currency) || 'NGN',
          walletUpdatedAt: safeString(wallet?.updated_at),
          adminRole: safeString(admin?.role),
          isAdmin: Boolean(admin?.role),
        }
      })

      setUsers(rows)
    } catch (error: any) {
      console.error('[admin users] failed to fetch users:', error)
      setMessage(error?.message || 'Failed to load onboarded users')
      setUsers([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void fetchUsers()
  }, [])

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase()

    return users.filter((user) => {
      const matchesSearch =
        query === '' ||
        user.fullName.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query) ||
        user.phone.toLowerCase().includes(query) ||
        user.companyName.toLowerCase().includes(query) ||
        user.id.toLowerCase().includes(query)

      const matchesFilter =
        filter === 'all'
          ? true
          : filter === 'verified'
            ? user.emailVerified
            : filter === 'unverified'
              ? !user.emailVerified
              : filter === 'admins'
                ? user.isAdmin
                : true

      return matchesSearch && matchesFilter
    })
  }, [users, search, filter])

  const totalUsers = users.length
  const verifiedUsers = users.filter((user) => user.emailVerified).length
  const adminUsers = users.filter((user) => user.isAdmin).length
  const totalWalletBalance = users.reduce((sum, user) => sum + Number(user.walletBalance || 0), 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Users</h1>
          <p className="mt-2 text-muted-foreground">
            View all onboarded users, wallet balances, and account status.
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
            placeholder="Search by name, email, phone, company, or user ID"
            className="w-full rounded-lg border border-border bg-background px-4 py-3 text-foreground outline-none"
          />

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as 'all' | 'verified' | 'unverified' | 'admins')}
            className="w-full rounded-lg border border-border bg-background px-4 py-3 text-foreground outline-none"
          >
            <option value="all">All Users</option>
            <option value="verified">Verified Emails</option>
            <option value="unverified">Unverified Emails</option>
            <option value="admins">Admins Only</option>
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
                        <p className="font-semibold text-foreground">{user.fullName || 'Unnamed User'}</p>
                        <p className="text-muted-foreground">{user.email || 'No email'}</p>
                        {user.companyName ? (
                          <p className="text-xs text-muted-foreground">Company: {user.companyName}</p>
                        ) : null}
                        <p className="text-xs text-muted-foreground break-all">ID: {user.id}</p>
                      </div>
                    </td>

                    <td className="px-6 py-4 text-foreground">
                      {user.phone || <span className="text-muted-foreground">-</span>}
                    </td>

                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        <p className="font-semibold text-foreground">
                          {formatMoney(user.walletBalance, user.walletCurrency)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Updated: {formatDate(user.walletUpdatedAt)}
                        </p>
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                          user.emailVerified
                            ? 'bg-green-100 text-green-700'
                            : 'bg-yellow-100 text-yellow-700'
                        }`}
                      >
                        {user.emailVerified ? 'Verified' : 'Not Verified'}
                      </span>
                    </td>

                    <td className="px-6 py-4">
                      <span className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                        {titleCase(user.identityStatus || 'unverified')}
                      </span>
                    </td>

                    <td className="px-6 py-4">
                      {user.isAdmin ? (
                        <span className="inline-flex rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-700">
                          {titleCase(user.adminRole)}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">User</span>
                      )}
                    </td>

                    <td className="px-6 py-4 text-muted-foreground">{formatDate(user.createdAt)}</td>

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
                <h2 className="text-2xl font-bold text-foreground">{selectedUser.fullName || 'User Details'}</h2>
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
              <DetailCard label="Full Name" value={selectedUser.fullName || '-'} />
              <DetailCard label="First Name" value={selectedUser.firstName || '-'} />
              <DetailCard label="Last Name" value={selectedUser.lastName || '-'} />
              <DetailCard label="Email" value={selectedUser.email || '-'} />
              <DetailCard label="Phone" value={selectedUser.phone || '-'} />
              <DetailCard label="Company Name" value={selectedUser.companyName || '-'} />
              <DetailCard label="Date of Birth" value={selectedUser.dateOfBirth || '-'} />
              <DetailCard
                label="Email Verification"
                value={selectedUser.emailVerified ? 'Verified' : 'Not Verified'}
              />
              <DetailCard
                label="Identity Status"
                value={titleCase(selectedUser.identityStatus || 'unverified')}
              />
              <DetailCard
                label="Wallet Balance"
                value={formatMoney(selectedUser.walletBalance, selectedUser.walletCurrency)}
              />
              <DetailCard
                label="Role"
                value={selectedUser.isAdmin ? titleCase(selectedUser.adminRole) : 'User'}
              />
              <DetailCard label="Joined" value={formatDate(selectedUser.createdAt)} />
              <DetailCard label="Wallet Updated" value={formatDate(selectedUser.walletUpdatedAt)} />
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