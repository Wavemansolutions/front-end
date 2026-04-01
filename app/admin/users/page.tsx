'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type Profile = {
  id: string
  email: string | null
  full_name: string | null
  company_name: string | null
  phone: string | null
  created_at?: string
}

type Wallet = {
  user_id: string
  balance: number
  currency: string
}

type AdminRole = {
  user_id: string
  role: string
}

type UserRow = {
  id: string
  email: string
  full_name: string
  company_name: string
  phone: string
  balance: number
  currency: string
  admin_role: string | null
}

export default function AdminUsersPage() {
  const supabase = createClient()

  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [users, setUsers] = useState<UserRow[]>([])

  useEffect(() => {
    loadUsers()
  }, [])

  const loadUsers = async () => {
    try {
      setLoading(true)
      setMessage('')

      const [{ data: profiles, error: profilesError }, { data: wallets }, { data: roles }] =
        await Promise.all([
          supabase
            .from('profiles')
            .select('id, email, full_name, company_name, phone, created_at')
            .order('created_at', { ascending: false }),
          supabase.from('wallets').select('user_id, balance, currency'),
          supabase.from('admin_roles').select('user_id, role'),
        ])

      if (profilesError) {
        throw new Error(profilesError.message)
      }

      const walletMap = new Map<string, Wallet>()
      ;(wallets || []).forEach((wallet: Wallet) => {
        walletMap.set(wallet.user_id, wallet)
      })

      const roleMap = new Map<string, string>()
      ;(roles || []).forEach((role: AdminRole) => {
        roleMap.set(role.user_id, role.role)
      })

      const combined: UserRow[] = (profiles || []).map((profile: Profile) => {
        const wallet = walletMap.get(profile.id)
        return {
          id: profile.id,
          email: profile.email || 'No email',
          full_name: profile.full_name || '',
          company_name: profile.company_name || '',
          phone: profile.phone || '',
          balance: Number(wallet?.balance || 0),
          currency: wallet?.currency || 'NGN',
          admin_role: roleMap.get(profile.id) || null,
        }
      })

      setUsers(combined)
    } catch (error: any) {
      setMessage(error.message || 'Failed to load users')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <div className="text-muted-foreground">Loading users...</div>
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Users</h1>
        <p className="text-muted-foreground mt-2">All registered users</p>
      </div>

      {message ? (
        <div className="rounded-lg border border-border bg-card px-4 py-3 text-sm text-foreground">
          {message}
        </div>
      ) : null}

      <div className="border border-border rounded-lg overflow-hidden bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted border-b border-border">
              <tr>
                <th className="px-4 py-3 text-left">Email</th>
                <th className="px-4 py-3 text-left">Full Name</th>
                <th className="px-4 py-3 text-left">Company</th>
                <th className="px-4 py-3 text-left">Phone</th>
                <th className="px-4 py-3 text-left">Wallet</th>
                <th className="px-4 py-3 text-left">Admin Role</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="border-b border-border">
                  <td className="px-4 py-3">{user.email}</td>
                  <td className="px-4 py-3">{user.full_name || '-'}</td>
                  <td className="px-4 py-3">{user.company_name || '-'}</td>
                  <td className="px-4 py-3">{user.phone || '-'}</td>
                  <td className="px-4 py-3">
                    {user.currency === 'NGN' ? '₦' : user.currency}
                    {user.balance.toLocaleString()}
                  </td>
                  <td className="px-4 py-3">{user.admin_role || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}