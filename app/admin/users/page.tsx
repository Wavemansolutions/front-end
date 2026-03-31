'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

interface User {
  id: string
  email: string
  full_name: string | null
  company_name: string | null
  phone: string | null
}

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [showRoleModal, setShowRoleModal] = useState(false)

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const supabase = createClient()
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .order('created_at', { ascending: false })

        if (error) throw error
        setUsers(data || [])
      } catch (error) {
        console.error('[v0] Failed to fetch users:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchUsers()
  }, [])

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-foreground">User Management</h1>
        <button className="px-4 py-2 bg-primary text-primary-foreground rounded hover:bg-primary/90">
          + Add Admin Role
        </button>
      </div>

      {loading ? (
        <div className="text-center text-muted-foreground">Loading users...</div>
      ) : users.length === 0 ? (
        <div className="text-center text-muted-foreground py-8">No users found</div>
      ) : (
        <div className="border border-border rounded-lg overflow-hidden">
          <table className="w-full">
            <thead className="bg-muted border-b border-border">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">Email</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">Name</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">Company</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">Phone</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {users.map((user) => (
                <tr key={user.id} className="hover:bg-muted/50">
                  <td className="px-6 py-3 text-sm text-foreground">{user.email}</td>
                  <td className="px-6 py-3 text-sm text-foreground">{user.full_name || '-'}</td>
                  <td className="px-6 py-3 text-sm text-foreground">{user.company_name || '-'}</td>
                  <td className="px-6 py-3 text-sm text-foreground">{user.phone || '-'}</td>
                  <td className="px-6 py-3 text-sm">
                    <button
                      onClick={() => {
                        setSelectedUser(user)
                        setShowRoleModal(true)
                      }}
                      className="px-3 py-1 bg-blue-600 text-white rounded text-xs hover:bg-blue-700"
                    >
                      Manage Role
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showRoleModal && selectedUser && (
        <RoleModal
          user={selectedUser}
          onClose={() => {
            setShowRoleModal(false)
            setSelectedUser(null)
          }}
          onSave={() => {
            setShowRoleModal(false)
            setSelectedUser(null)
          }}
        />
      )}
    </div>
  )
}

function RoleModal({
  user,
  onClose,
  onSave,
}: {
  user: User
  onClose: () => void
  onSave: () => void
}) {
  const [role, setRole] = useState<'super_admin' | 'admin' | 'moderator' | 'none'>('none')
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    setSaving(true)
    try {
      // Get the session token
      const supabase = createClient()
      const { data: { session }, error: sessionError } = await supabase.auth.getSession()

      if (sessionError || !session) {
        throw new Error('Not authenticated')
      }

      const authHeader = { 'Authorization': `Bearer ${session.access_token}` }

      if (role === 'none') {
        // Remove admin role
        const response = await fetch('/api/admin/users/remove-role', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...authHeader },
          body: JSON.stringify({ userId: user.id }),
        })

        if (!response.ok) throw new Error('Failed to remove role')
      } else {
        // Assign admin role
        const response = await fetch('/api/admin/users/assign-role', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...authHeader },
          body: JSON.stringify({ userId: user.id, role }),
        })

        if (!response.ok) throw new Error('Failed to assign role')
      }

      alert('Role updated successfully')
      onSave()
    } catch (error) {
      console.error('[v0] Error updating role:', error)
      alert(error instanceof Error ? error.message : 'Failed to update role')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-background border border-border rounded-lg p-6 max-w-md w-full">
        <h2 className="text-xl font-bold text-foreground mb-4">Manage Admin Role</h2>
        <p className="text-sm text-muted-foreground mb-4">{user.email}</p>

        <div className="space-y-3 mb-6">
          {[
            { value: 'none', label: 'No Admin Role' },
            { value: 'moderator', label: 'Moderator (View Only)' },
            { value: 'admin', label: 'Admin (Full Access)' },
            { value: 'super_admin', label: 'Super Admin (All Powers)' },
          ].map((option) => (
            <label key={option.value} className="flex items-center cursor-pointer">
              <input
                type="radio"
                value={option.value}
                checked={role === option.value}
                onChange={(e) => setRole(e.target.value as any)}
                className="mr-3"
              />
              <span className="text-foreground text-sm">{option.label}</span>
            </label>
          ))}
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
