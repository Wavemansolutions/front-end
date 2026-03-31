'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

interface UserWallet {
  id: string
  user_id: string
  balance: number
  currency: string
  created_at: string
  updated_at: string
}

export default function WalletsPage() {
  const [wallets, setWallets] = useState<(UserWallet & { userEmail?: string })[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedWallet, setSelectedWallet] = useState<UserWallet | null>(null)
  const [showAdjustModal, setShowAdjustModal] = useState(false)

  useEffect(() => {
    fetchWallets()
  }, [])

  const fetchWallets = async () => {
    try {
      setLoading(true)
      const supabase = createClient()

      const { data: walletData, error: walletError } = await supabase
        .from('wallets')
        .select('*')
        .order('updated_at', { ascending: false })
        .limit(100)

      if (walletError) throw walletError

      const { data: profileData } = await supabase.from('profiles').select('id, email')

      const profileMap = Object.fromEntries(
        (profileData || []).map((p: { id: string; email: string }) => [p.id, p.email])
      )

      const combined =
        walletData?.map((w: UserWallet) => ({
          ...w,
          userEmail: profileMap[w.user_id] || 'Unknown',
        })) || []

      setWallets(combined)
    } catch (error) {
      console.error('[v0] Failed to fetch wallets:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-foreground">Wallet Management</h1>
      </div>

      {loading ? (
        <div className="text-center text-muted-foreground">Loading wallets...</div>
      ) : wallets.length === 0 ? (
        <div className="text-center text-muted-foreground py-8">No wallets found</div>
      ) : (
        <div className="border border-border rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted border-b border-border">
              <tr>
                <th className="px-6 py-3 text-left font-semibold text-foreground">User Email</th>
                <th className="px-6 py-3 text-left font-semibold text-foreground">Balance</th>
                <th className="px-6 py-3 text-left font-semibold text-foreground">Currency</th>
                <th className="px-6 py-3 text-left font-semibold text-foreground">Last Updated</th>
                <th className="px-6 py-3 text-left font-semibold text-foreground">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {wallets.map((wallet) => (
                <tr key={wallet.id} className="hover:bg-muted/50">
                  <td className="px-6 py-3 text-foreground">{wallet.userEmail}</td>
                  <td className="px-6 py-3 font-semibold text-foreground">
                    {wallet.currency === 'NGN' ? '₦' : wallet.currency}{' '}
                    {Number(wallet.balance).toLocaleString()}
                  </td>
                  <td className="px-6 py-3 text-foreground uppercase">{wallet.currency}</td>
                  <td className="px-6 py-3 text-muted-foreground">
                    {new Date(wallet.updated_at).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-3">
                    <button
                      onClick={() => {
                        setSelectedWallet(wallet)
                        setShowAdjustModal(true)
                      }}
                      className="px-3 py-1 bg-green-600 text-white rounded text-xs hover:bg-green-700"
                    >
                      Adjust
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showAdjustModal && selectedWallet && (
        <AdjustWalletModal
          wallet={selectedWallet}
          onClose={() => {
            setShowAdjustModal(false)
            setSelectedWallet(null)
          }}
          onSave={() => {
            setShowAdjustModal(false)
            setSelectedWallet(null)
            fetchWallets()
          }}
        />
      )}
    </div>
  )
}

function AdjustWalletModal({
  wallet,
  onClose,
  onSave,
}: {
  wallet: UserWallet
  onClose: () => void
  onSave: () => void
}) {
  const [type, setType] = useState<'add' | 'remove'>('add')
  const [amount, setAmount] = useState('')
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    if (!amount || !reason.trim()) {
      alert('Please fill in all fields')
      return
    }

    const parsedAmount = parseFloat(amount)

    if (Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      alert('Please enter a valid amount')
      return
    }

    try {
      setSaving(true)

      const supabase = createClient()
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession()

      if (sessionError || !session) {
        throw new Error('Not authenticated')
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
        console.error('[v0] wallet adjust API error response:', data)
        throw new Error(data?.error || `Request failed with status ${response.status}`)
      }

      alert(
        `${type === 'add' ? 'Funds added' : 'Funds removed'} successfully. New balance: ${
          wallet.currency === 'NGN' ? '₦' : wallet.currency
        } ${Number(data?.newBalance || 0).toLocaleString()}`
      )

      onSave()
    } catch (error) {
      console.error('[v0] Wallet adjustment error:', error)
      alert(error instanceof Error ? error.message : 'Failed to adjust wallet')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-background border border-border rounded-lg p-6 max-w-md w-full">
        <h2 className="text-xl font-bold text-foreground mb-4">Adjust Wallet Balance</h2>

        <div className="bg-muted p-3 rounded mb-4">
          <p className="text-sm text-muted-foreground">Current Balance</p>
          <p className="text-2xl font-bold text-foreground">
            {wallet.currency === 'NGN' ? '₦' : wallet.currency} {Number(wallet.balance).toLocaleString()}
          </p>
        </div>

        <div className="space-y-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Type</label>
            <div className="flex gap-2">
              {(['add', 'remove'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setType(t)}
                  className={`flex-1 px-3 py-2 rounded text-sm font-medium transition-colors ${
                    type === t
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-foreground hover:bg-muted/80'
                  }`}
                >
                  {t === 'add' ? '➕ Add Funds' : '➖ Remove Funds'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1">Amount</label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="w-full px-3 py-2 border border-border rounded text-foreground bg-background"
              step="0.01"
              min="0"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1">Reason *</label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Explain why you're adjusting this wallet"
              className="w-full px-3 py-2 border border-border rounded text-foreground bg-background"
              rows={3}
            />
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 border border-border rounded hover:bg-muted text-foreground"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 px-4 py-2 bg-primary text-primary-foreground rounded hover:bg-primary/90 disabled:opacity-50"
          >
            {saving ? 'Processing...' : type === 'add' ? 'Add Funds' : 'Remove Funds'}
          </button>
        </div>
      </div>
    </div>
  )
}