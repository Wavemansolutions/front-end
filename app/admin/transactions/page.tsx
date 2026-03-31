'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

interface Transaction {
  id: string
  user_id: string
  amount: number
  type: 'credit' | 'debit'
  description: string
  status: string
  paystack_reference: string | null
  created_at: string
  edited_by: string | null
  edited_at: string | null
  edited_reason: string | null
}

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [filter, setFilter] = useState<'all' | 'credit' | 'debit'>('all')

  useEffect(() => {
    fetchTransactions()
  }, [filter])

  const fetchTransactions = async () => {
    try {
      setLoading(true)
      const supabase = createClient()

      let query = supabase
        .from('wallet_transactions')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100)

      if (filter !== 'all') {
        query = query.eq('type', filter)
      }

      const { data, error } = await query

      if (error) throw error
      setTransactions(data || [])
    } catch (error) {
      console.error('[v0] Failed to fetch transactions:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-foreground">Transactions</h1>
      </div>

      <div className="mb-6 flex gap-2">
        {['all', 'credit', 'debit'].map((type) => (
          <button
            key={type}
            onClick={() => setFilter(type as any)}
            className={`px-4 py-2 rounded text-sm font-medium transition-colors ${
              filter === type
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-foreground hover:bg-muted/80'
            }`}
          >
            {type.charAt(0).toUpperCase() + type.slice(1)}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center text-muted-foreground">Loading transactions...</div>
      ) : transactions.length === 0 ? (
        <div className="text-center text-muted-foreground py-8">No transactions found</div>
      ) : (
        <div className="border border-border rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted border-b border-border">
              <tr>
                <th className="px-6 py-3 text-left font-semibold text-foreground">User ID</th>
                <th className="px-6 py-3 text-left font-semibold text-foreground">Amount</th>
                <th className="px-6 py-3 text-left font-semibold text-foreground">Type</th>
                <th className="px-6 py-3 text-left font-semibold text-foreground">Description</th>
                <th className="px-6 py-3 text-left font-semibold text-foreground">Date</th>
                <th className="px-6 py-3 text-left font-semibold text-foreground">Status</th>
                <th className="px-6 py-3 text-left font-semibold text-foreground">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {transactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-muted/50">
                  <td className="px-6 py-3 font-mono text-xs text-foreground">{tx.user_id.slice(0, 8)}...</td>
                  <td className={`px-6 py-3 font-semibold ${tx.type === 'credit' ? 'text-green-600' : 'text-red-600'}`}>
                    {tx.type === 'credit' ? '+' : '-'}₦{Math.abs(tx.amount).toLocaleString()}
                  </td>
                  <td className="px-6 py-3 capitalize text-foreground">{tx.type}</td>
                  <td className="px-6 py-3 text-foreground truncate max-w-xs">{tx.description}</td>
                  <td className="px-6 py-3 text-muted-foreground">{new Date(tx.created_at).toLocaleDateString()}</td>
                  <td className="px-6 py-3">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      tx.status === 'success' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                    }`}>
                      {tx.status}
                    </span>
                  </td>
                  <td className="px-6 py-3">
                    <button
                      onClick={() => {
                        setSelectedTx(tx)
                        setShowEditModal(true)
                      }}
                      className="px-3 py-1 bg-blue-600 text-white rounded text-xs hover:bg-blue-700"
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showEditModal && selectedTx && (
        <EditTransactionModal
          transaction={selectedTx}
          onClose={() => {
            setShowEditModal(false)
            setSelectedTx(null)
          }}
          onSave={() => {
            setShowEditModal(false)
            setSelectedTx(null)
            fetchTransactions()
          }}
        />
      )}
    </div>
  )
}

function EditTransactionModal({
  transaction,
  onClose,
  onSave,
}: {
  transaction: Transaction
  onClose: () => void
  onSave: () => void
}) {
  const [description, setDescription] = useState(transaction.description)
  const [status, setStatus] = useState(transaction.status)
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    if (!reason.trim()) {
      alert('Please provide a reason for the edit')
      return
    }

    setSaving(true)
    try {
      // Get the session token
      const supabase = createClient()
      const { data: { session }, error: sessionError } = await supabase.auth.getSession()

      if (sessionError || !session) {
        throw new Error('Not authenticated')
      }

      const response = await fetch('/api/admin/transactions/edit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          transactionId: transaction.id,
          userId: transaction.user_id,
          newDescription: description,
          newStatus: status,
          reason,
          oldValue: {
            description: transaction.description,
            status: transaction.status,
          },
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to update transaction')
      }

      alert('Transaction updated successfully')
      onSave()
    } catch (error) {
      console.error('[v0] Error updating transaction:', error)
      alert(error instanceof Error ? error.message : 'Failed to update transaction')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-background border border-border rounded-lg p-6 max-w-md w-full">
        <h2 className="text-xl font-bold text-foreground mb-4">Edit Transaction</h2>

        <div className="space-y-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-foreground mb-1">Description</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 border border-border rounded text-foreground bg-background"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full px-3 py-2 border border-border rounded text-foreground bg-background"
            >
              <option value="pending">Pending</option>
              <option value="success">Success</option>
              <option value="failed">Failed</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1">Reason for Edit *</label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Explain why you're editing this transaction"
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
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  )
}
