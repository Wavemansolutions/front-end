'use client'

import { useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type WalletRow = {
  id: string
  user_id: string
  balance: number
  currency: string
  created_at: string | null
  updated_at: string | null
}

type ProfileRow = {
  id: string
  email?: string | null
  full_name?: string | null
  first_name?: string | null
  last_name?: string | null
  phone?: string | null
}

type WalletWithUser = WalletRow & {
  userEmail: string
  userName: string
  userPhone: string
}

function formatMoney(amount?: number | null, currency?: string | null) {
  const value = Number(amount || 0)
  if ((currency || 'NGN').toUpperCase() === 'NGN') {
    return `₦${value.toLocaleString()}`
  }
  return `${currency || 'NGN'} ${value.toLocaleString()}`
}

function formatDate(value?: string | null) {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '-'
  return date.toLocaleString()
}

export default function WalletsPage() {
  const supabase = createClient()

  const [wallets, setWallets] = useState<WalletWithUser[]>([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [search, setSearch] = useState('')
  const [selectedWallet, setSelectedWallet] = useState<WalletWithUser | null>(null)

  const fetchWallets = async () => {
    try {
      setLoading(true)
      setMessage('')

      const { data: walletData, error: walletError } = await supabase
        .from('wallets')
        .select('id, user_id, balance, currency, created_at, updated_at')
        .order('updated_at', { ascending: false })

      if (walletError) {
        throw new Error(walletError.message)
      }

      const userIds = (walletData || []).map((wallet) => wallet.user_id).filter(Boolean)

      let profileMap: Record<string, ProfileRow> = {}

      if (userIds.length > 0) {
        const { data: profiles, error: profileError } = await supabase
          .from('profiles')
          .select('id, email, full_name, first_name, last_name, phone')
          .in('id', userIds)

        if (profileError) {
          throw new Error(profileError.message)
        }

        profileMap = Object.fromEntries(
          (profiles || []).map((profile) => [profile.id, profile as ProfileRow])
        )
      }

      const combined: WalletWithUser[] = (walletData || []).map((wallet: any) => {
        const profile = profileMap[wallet.user_id]

        const fullName =
          profile?.full_name ||
          [profile?.first_name, profile?.last_name].filter(Boolean).join(' ') ||
          'Unknown User'

        return {
          ...wallet,
          balance: Number(wallet.balance || 0),
          userEmail: profile?.email || 'No email',
          userName: fullName,
          userPhone: profile?.phone || '-',
        }
      })

      setWallets(combined)
    } catch (error: any) {
      setMessage(error.message || 'Failed to fetch wallets')
      setWallets([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void fetchWallets()
  }, [])

  const filteredWallets = useMemo(() => {
    const q = search.trim().toLowerCase()

    return wallets.filter((wallet) => {
      if (!q) return true

      return (
        String(wallet.userName || '').toLowerCase().includes(q) ||
        String(wallet.userEmail || '').toLowerCase().includes(q) ||
        String(wallet.userPhone || '').toLowerCase().includes(q) ||
        String(wallet.user_id || '').toLowerCase().includes(q)
      )
    })
  }, [wallets, search])

  const totalWalletBalance = useMemo(() => {
    return filteredWallets.reduce((sum, wallet) => sum + Number(wallet.balance || 0), 0)
  }, [filteredWallets])

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Wallet Management</h1>
          <p className="mt-2 text-muted-foreground">
            View all user wallets and manually add or remove funds.
          </p>
        </div>

        <button
          onClick={() => void fetchWallets()}
          className="inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Refresh Wallets
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-5">
          <p className="text-sm text-muted-foreground">Total Wallets</p>
          <p className="mt-2 text-3xl font-bold text-foreground">{filteredWallets.length}</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <p className="text-sm text-muted-foreground">Combined Balance</p>
          <p className="mt-2 text-3xl font-bold text-foreground">₦{totalWalletBalance.toLocaleString()}</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <p className="text-sm text-muted-foreground">Search Result</p>
          <p className="mt-2 text-3xl font-bold text-foreground">
            {filteredWallets.length} / {wallets.length}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-4">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, email, phone or user ID"
          className="w-full rounded-lg border border-border bg-background px-4 py-3 text-foreground outline-none"
        />
      </div>

      {message ? (
        <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {message}
        </div>
      ) : null}

      {loading ? (
        <div className="rounded-2xl border border-border bg-card p-8 text-center text-muted-foreground">
          Loading wallets...
        </div>
      ) : filteredWallets.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-8 text-center text-muted-foreground">
          No wallets found.
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-sm">
              <thead className="border-b border-border bg-muted/50">
                <tr>
                  <th className="px-6 py-4 text-left font-semibold text-foreground">User</th>
                  <th className="px-6 py-4 text-left font-semibold text-foreground">Email</th>
                  <th className="px-6 py-4 text-left font-semibold text-foreground">Phone</th>
                  <th className="px-6 py-4 text-left font-semibold text-foreground">Balance</th>
                  <th className="px-6 py-4 text-left font-semibold text-foreground">Currency</th>
                  <th className="px-6 py-4 text-left font-semibold text-foreground">Updated</th>
                  <th className="px-6 py-4 text-left font-semibold text-foreground">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredWallets.map((wallet) => (
                  <tr key={wallet.id} className="hover:bg-muted/40">
                    <td className="px-6 py-4 text-foreground">{wallet.userName}</td>
                    <td className="px-6 py-4 text-foreground">{wallet.userEmail}</td>
                    <td className="px-6 py-4 text-foreground">{wallet.userPhone}</td>
                    <td className="px-6 py-4 font-semibold text-foreground">
                      {formatMoney(wallet.balance, wallet.currency)}
                    </td>
                    <td className="px-6 py-4 text-foreground uppercase">
  {wallet.currency || 'NGN'}
</td>
                    <td className="px-6 py-4 text-muted-foreground">{formatDate(wallet.updated_at)}</td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => setSelectedWallet(wallet)}
                        className="rounded-lg bg-primary px-4 py-2 text-xs font-medium text-primary-foreground hover:bg-primary/90"
                      >
                        Manage Wallet
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedWallet ? (
        <AdjustWalletModal
          wallet={selectedWallet}
          onClose={() => setSelectedWallet(null)}
          onSaved={() => {
            setSelectedWallet(null)
            void fetchWallets()
          }}
        />
      ) : null}
    </div>
  )
}

function AdjustWalletModal({
  wallet,
  onClose,
  onSaved,
}: {
  wallet: WalletWithUser
  onClose: () => void
  onSaved: () => void
}) {
  const supabase = createClient()

  const [type, setType] = useState<'add' | 'remove'>('add')
  const [amount, setAmount] = useState('')
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)

  const previewAmount = Number(amount || 0)
  const nextBalance =
    type === 'add'
      ? Number(wallet.balance || 0) + (Number.isFinite(previewAmount) ? previewAmount : 0)
      : Number(wallet.balance || 0) - (Number.isFinite(previewAmount) ? previewAmount : 0)

  const handleSave = async () => {
    const parsedAmount = Number(amount)

    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      alert('Enter a valid amount')
      return
    }

    if (!reason.trim()) {
      alert('Enter a reason for this wallet adjustment')
      return
    }

    if (type === 'remove' && parsedAmount > Number(wallet.balance || 0)) {
      alert('You cannot remove more than the user current balance')
      return
    }

    try {
      setSaving(true)

      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession()

      if (sessionError || !session?.access_token) {
        throw new Error('Your session has expired. Please log in again.')
      }

      const response = await fetch('/api/admin/wallets/adjust', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          userId: wallet.user_id,
          amount: parsedAmount,
          type,
          reason: reason.trim(),
        }),
      })

      const data = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(data?.error || 'Failed to adjust wallet')
      }

      alert(
        `${type === 'add' ? 'Funds added' : 'Funds removed'} successfully. New balance: ${formatMoney(
          Number(data?.newBalance || 0),
          wallet.currency
        )}`
      )

      onSaved()
    } catch (error: any) {
      alert(error.message || 'Failed to adjust wallet')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-border bg-background p-6 shadow-2xl">
        <div className="mb-5">
          <h2 className="text-2xl font-bold text-foreground">Manage Wallet</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {wallet.userName} • {wallet.userEmail}
          </p>
        </div>

        <div className="mb-4 rounded-xl border border-border bg-card p-4">
          <div className="text-sm text-muted-foreground">Current Balance</div>
          <div className="mt-2 text-3xl font-bold text-foreground">
            {formatMoney(wallet.balance, wallet.currency)}
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="mb-2 block text-sm font-medium text-foreground">Action</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setType('add')}
                className={`rounded-lg px-4 py-3 text-sm font-medium ${
                  type === 'add'
                    ? 'bg-green-600 text-white'
                    : 'bg-muted text-foreground hover:bg-muted/80'
                }`}
              >
                Add Funds
              </button>

              <button
                type="button"
                onClick={() => setType('remove')}
                className={`rounded-lg px-4 py-3 text-sm font-medium ${
                  type === 'remove'
                    ? 'bg-red-600 text-white'
                    : 'bg-muted text-foreground hover:bg-muted/80'
                }`}
              >
                Remove Funds
              </button>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-foreground">Amount</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="w-full rounded-lg border border-border bg-background px-4 py-3 text-foreground outline-none"
            />
          </div>

          <div className="rounded-xl border border-border bg-card p-4 text-sm">
            <div className="flex items-center justify-between gap-4">
              <span className="text-muted-foreground">Current</span>
              <strong className="text-foreground">{formatMoney(wallet.balance, wallet.currency)}</strong>
            </div>
            <div className="mt-2 flex items-center justify-between gap-4">
              <span className="text-muted-foreground">After {type === 'add' ? 'credit' : 'debit'}</span>
              <strong className={nextBalance < 0 ? 'text-red-500' : 'text-foreground'}>
                {formatMoney(nextBalance, wallet.currency)}
              </strong>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-foreground">Reason</label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={4}
              placeholder="Explain why you are adjusting this wallet"
              className="w-full rounded-lg border border-border bg-background px-4 py-3 text-foreground outline-none"
            />
          </div>
        </div>

        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-lg border border-border px-4 py-3 text-foreground hover:bg-muted"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="flex-1 rounded-lg bg-primary px-4 py-3 font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            {saving ? 'Processing...' : type === 'add' ? 'Add Funds' : 'Remove Funds'}
          </button>
        </div>
      </div>
    </div>
  )
}