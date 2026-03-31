'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

interface AdminRole {
  id: string
  user_id: string
  role: 'super_admin' | 'admin' | 'moderator'
  userEmail?: string
}

export default function RolesPage() {
  const [admins, setAdmins] = useState<AdminRole[]>([])
  const [loading, setLoading] = useState(true)
  const [currentUserRole, setCurrentUserRole] = useState<string | null>(null)

  useEffect(() => {
    fetchAdmins()
    getCurrentUserRole()
  }, [])

  const fetchAdmins = async () => {
    try {
      const supabase = createClient()

      const { data: rolesData, error: rolesError } = await supabase
        .from('admin_roles')
        .select('*')
        .order('role')

      if (rolesError) throw rolesError

      // Get user emails
      const { data: profileData } = await supabase
        .from('profiles')
        .select('id, email')

      const profileMap = Object.fromEntries(profileData?.map((p: any) => [p.id, p.email]) || [])

      const combined = rolesData?.map((r: any) => ({
        ...r,
        userEmail: profileMap[r.user_id] || 'Unknown',
      })) || []

      setAdmins(combined)
    } catch (error) {
      console.error('[v0] Failed to fetch admin roles:', error)
    } finally {
      setLoading(false)
    }
  }

  const getCurrentUserRole = async () => {
    try {
      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) return

      const { data } = await supabase
        .from('admin_roles')
        .select('role')
        .eq('user_id', user.id)
        .single()

      setCurrentUserRole(data?.role || null)
    } catch (error) {
      console.error('[v0] Failed to get current user role:', error)
    }
  }

  const canManageRoles = currentUserRole === 'super_admin'

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-foreground">Admin Roles</h1>
      </div>

      {!canManageRoles && (
        <div className="bg-yellow-100 border border-yellow-300 text-yellow-700 px-4 py-3 rounded mb-6">
          Only Super Admins can manage roles
        </div>
      )}

      {loading ? (
        <div className="text-center text-muted-foreground">Loading admin roles...</div>
      ) : admins.length === 0 ? (
        <div className="text-center text-muted-foreground py-8">No admin roles assigned</div>
      ) : (
        <div className="border border-border rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted border-b border-border">
              <tr>
                <th className="px-6 py-3 text-left font-semibold text-foreground">Email</th>
                <th className="px-6 py-3 text-left font-semibold text-foreground">Role</th>
                <th className="px-6 py-3 text-left font-semibold text-foreground">Permissions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {admins.map((admin) => (
                <tr key={admin.id} className="hover:bg-muted/50">
                  <td className="px-6 py-3 text-foreground">{admin.userEmail}</td>
                  <td className="px-6 py-3">
                    <RoleBadge role={admin.role} />
                  </td>
                  <td className="px-6 py-3">
                    <PermissionsList role={admin.role} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function RoleBadge({ role }: { role: string }) {
  const colors = {
    super_admin: 'bg-red-100 text-red-700',
    admin: 'bg-blue-100 text-blue-700',
    moderator: 'bg-green-100 text-green-700',
  }

  return (
    <span className={`px-2 py-1 rounded text-xs font-medium ${colors[role as keyof typeof colors]}`}>
      {role.replace('_', ' ').toUpperCase()}
    </span>
  )
}

function PermissionsList({ role }: { role: string }) {
  const permissions = {
    super_admin: [
      'Manage Users',
      'Manage Transactions',
      'Adjust Wallets',
      'Manage Services',
      'Assign Admin Roles',
      'View Audit Logs',
    ],
    admin: [
      'Manage Users',
      'Manage Transactions',
      'Adjust Wallets',
      'Manage Services',
      'View Audit Logs',
    ],
    moderator: ['View Transactions', 'View Audit Logs'],
  }

  const perms = permissions[role as keyof typeof permissions] || []

  return (
    <div className="flex flex-wrap gap-1">
      {perms.map((perm, idx) => (
        <span key={idx} className="px-2 py-1 bg-muted rounded text-xs text-foreground">
          {perm}
        </span>
      ))}
    </div>
  )
}
