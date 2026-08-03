'use client'

import { useEffect, useState, type ChangeEvent } from 'react'
import { createClient } from '@/lib/supabase/client'

interface Transaction {
  id: string
  user_id: string
  user_name?: string | null
  user_email?: string | null
  user_phone?: string | null
  amount: number | string
  type: 'credit' | 'debit'
  description: string | null
  status: string
  reference?: string | null
  paystack_reference?: string | null
  created_at: string
  edited_by?: string | null
  edited_at?: string | null
  edited_reason?: string | null
}

function isCompleted(status: string) {
  return ['completed', 'success', 'successful'].includes(String(status || '').toLowerCase())
}

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [filter, setFilter] = useState<'all' | 'credit' | 'debit'>('all')

  const fetchTransactions = async () => {
    try {
      setLoading(true)
      setErrorMessage('')

      const supabase = createClient()
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession()

      if (sessionError || !session) {
        throw new Error('Your session has expired. Please sign in again.')
      }

      const query = new URLSearchParams({ limit: '200' })
      if (filter !== 'all') query.set('type', filter)

      const response = await fetch(`/api/admin/transactions?${query.toString()}`, {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
        cache: 'no-store',
      })

      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(data?.error || 'Failed to load transactions')
      }

      setTransactions(Array.isArray(data?.transactions) ? data.transactions : [])
    } catch (error) {
      console.error('[admin transactions] failed to load:', error)
      setTransactions([])
      setErrorMessage(error instanceof Error ? error.message : 'Failed to load transactions')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTransactions()
  }, [filter])

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Transactions</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            All wallet credits, debits and service transactions across users.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchTransactions}
          disabled={loading}
          className="rounded bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
        >
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      <div className="mb-6 flex gap-2">
        {(['all', 'credit', 'debit'] as const).map((type) => (
          <button
            key={type}
            onClick={() => setFilter(type)}
            className={`rounded px-4 py-2 text-sm font-medium transition-colors ${
              filter === type
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-foreground hover:bg-muted/80'
            }`}
          >
            {type.charAt(0).toUpperCase() + type.slice(1)}
          </button>
        ))}
      </div>

      {errorMessage ? (
        <div className="mb-5 rounded border border-red-300 bg-red-50 p-4 text-sm text-red-700">
          {errorMessage}
        </div>
      ) : null}

      {loading ? (
        <div className="text-center text-muted-foreground">Loading transactions...</div>
      ) : transactions.length === 0 ? (
        <div className="py-8 text-center text-muted-foreground">No transactions found</div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full min-w-[1050px] text-sm">
            <thead className="border-b border-border bg-muted">
              <tr>
                <th className="px-5 py-3 text-left font-semibold text-foreground">User</th>
                <th className="px-5 py-3 text-left font-semibold text-foreground">Amount</th>
                <th className="px-5 py-3 text-left font-semibold text-foreground">Type</th>
                <th className="px-5 py-3 text-left font-semibold text-foreground">Description</th>
                <th className="px-5 py-3 text-left font-semibold text-foreground">Reference</th>
                <th className="px-5 py-3 text-left font-semibold text-foreground">Date</th>
                <th className="px-5 py-3 text-left font-semibold text-foreground">Status</th>
                <th className="px-5 py-3 text-left font-semibold text-foreground">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {transactions.map((tx) => {
                const numericAmount = Number(tx.amount || 0)
                return (
                  <tr key={tx.id} className="hover:bg-muted/50">
                    <td className="px-5 py-3 text-foreground">
                      <div className="font-medium">{tx.user_name || 'Unknown User'}</div>
                      <div className="text-xs text-muted-foreground">
                        {tx.user_email || `${tx.user_id.slice(0, 8)}...`}
                      </div>
                    </td>
                    <td
                      className={`px-5 py-3 font-semibold ${
                        tx.type === 'credit' ? 'text-green-600' : 'text-red-600'
                      }`}
                    >
                      {tx.type === 'credit' ? '+' : '-'}₦{Math.abs(numericAmount).toLocaleString()}
                    </td>
                    <td className="px-5 py-3 capitalize text-foreground">{tx.type}</td>
                    <td className="max-w-xs truncate px-5 py-3 text-foreground">
                      {tx.description || '-'}
                    </td>
                    <td className="max-w-[180px] truncate px-5 py-3 font-mono text-xs text-muted-foreground">
                      {tx.reference || tx.paystack_reference || '-'}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-muted-foreground">
                      {new Date(tx.created_at).toLocaleString()}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`rounded px-2 py-1 text-xs font-medium ${
                          isCompleted(tx.status)
                            ? 'bg-green-100 text-green-700'
                            : tx.status === 'failed'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-yellow-100 text-yellow-700'
                        }`}
                      >
                        {tx.status}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <button
                        onClick={() => {
                          setSelectedTx(tx)
                          setShowEditModal(true)
                        }}
                        className="rounded bg-blue-600 px-3 py-1 text-xs text-white hover:bg-blue-700"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {showEditModal && selectedTx ? (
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
      ) : null}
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
  const [description, setDescription] = useState(transaction.description || '')
  const [status, setStatus] = useState(
    String(transaction.status).toLowerCase() === 'success' ? 'completed' : transaction.status
  )
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    if (!reason.trim()) {
      alert('Please provide a reason for the edit')
      return
    }

    setSaving(true)
    try {
      const supabase = createClient()
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession()

      if (sessionError || !session) {
        throw new Error('Not authenticated')
      }

      const response = await fetch('/api/admin/transactions/edit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          transactionId: transaction.id,
          newDescription: description,
          newStatus: status,
          reason,
        }),
      })

      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(data?.error || 'Failed to update transaction')
      }

      alert('Transaction updated successfully')
      onSave()
    } catch (error) {
      console.error('[admin transactions] edit failed:', error)
      alert(error instanceof Error ? error.message : 'Failed to update transaction')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-lg border border-border bg-background p-6">
        <h2 className="mb-4 text-xl font-bold text-foreground">Edit Transaction</h2>

        <div className="mb-6 space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-foreground">Description</label>
            <input
              type="text"
              value={description}
              onChange={(event: ChangeEvent<HTMLInputElement>) => setDescription(event.target.value)}
              className="w-full rounded border border-border bg-background px-3 py-2 text-foreground"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-foreground">Status</label>
            <select
              value={status}
              onChange={(event: ChangeEvent<HTMLSelectElement>) => setStatus(event.target.value)}
              className="w-full rounded border border-border bg-background px-3 py-2 text-foreground"
            >
              <option value="pending">Pending</option>
              <option value="completed">Completed</option>
              <option value="failed">Failed</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-foreground">Reason for Edit *</label>
            <textarea
              value={reason}
              onChange={(event: ChangeEvent<HTMLTextAreaElement>) => setReason(event.target.value)}
              placeholder="Explain why you are editing this transaction"
              className="w-full rounded border border-border bg-background px-3 py-2 text-foreground"
              rows={3}
            />
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 rounded border border-border px-4 py-2 text-foreground hover:bg-muted"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 rounded bg-primary px-4 py-2 text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  )
}
