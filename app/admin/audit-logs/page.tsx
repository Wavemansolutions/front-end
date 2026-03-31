'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

interface AuditLog {
  id: string
  admin_id: string
  action: string
  target_user_id: string | null
  old_value: any
  new_value: any
  reason: string | null
  ip_address: string | null
  created_at: string
  adminEmail?: string
}

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | string>('all')
  const [actions] = useState([
    'edit_transaction',
    'adjust_wallet',
    'assign_admin_role',
    'remove_admin_role',
    'update_service_status',
  ])

  useEffect(() => {
    fetchLogs()
  }, [filter])

  const fetchLogs = async () => {
    try {
      setLoading(true)
      const supabase = createClient()

      let query = supabase
        .from('admin_audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200)

      if (filter !== 'all') {
        query = query.eq('action', filter)
      }

      const { data: logsData, error: logsError } = await query

      if (logsError) throw logsError

      // Get admin emails
      const { data: profileData } = await supabase
        .from('profiles')
        .select('id, email')

      const profileMap = Object.fromEntries(profileData?.map((p: any) => [p.id, p.email]) || [])

      const combined = logsData?.map((log: any) => ({
        ...log,
        adminEmail: profileMap[log.admin_id] || 'System',
      })) || []

      setLogs(combined)
    } catch (error) {
      console.error('[v0] Failed to fetch audit logs:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-foreground">Audit Logs</h1>
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        <button
          onClick={() => setFilter('all')}
          className={`px-4 py-2 rounded text-sm font-medium transition-colors ${
            filter === 'all'
              ? 'bg-primary text-primary-foreground'
              : 'bg-muted text-foreground hover:bg-muted/80'
          }`}
        >
          All Actions
        </button>
        {actions.map((action) => (
          <button
            key={action}
            onClick={() => setFilter(action)}
            className={`px-4 py-2 rounded text-sm font-medium transition-colors ${
              filter === action
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-foreground hover:bg-muted/80'
            }`}
          >
            {action.replace(/_/g, ' ').toUpperCase()}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center text-muted-foreground">Loading audit logs...</div>
      ) : logs.length === 0 ? (
        <div className="text-center text-muted-foreground py-8">No audit logs found</div>
      ) : (
        <div className="space-y-3">
          {logs.map((log) => (
            <AuditLogItem key={log.id} log={log} />
          ))}
        </div>
      )}
    </div>
  )
}

function AuditLogItem({ log }: { log: AuditLog }) {
  const [expanded, setExpanded] = useState(false)

  const actionLabel = log.action.replace(/_/g, ' ').toUpperCase()
  const timestamp = new Date(log.created_at).toLocaleString()

  return (
    <div className="border border-border rounded-lg p-4 bg-card">
      <div
        onClick={() => setExpanded(!expanded)}
        className="cursor-pointer flex justify-between items-start"
      >
        <div>
          <p className="font-semibold text-foreground">{actionLabel}</p>
          <div className="text-xs text-muted-foreground space-y-1 mt-1">
            <p>Admin: {log.adminEmail}</p>
            {log.target_user_id && <p>Target: {log.target_user_id.slice(0, 8)}...</p>}
            <p>Time: {timestamp}</p>
            {log.reason && <p className="text-xs">Reason: {log.reason}</p>}
          </div>
        </div>
        <span className="text-muted-foreground">{expanded ? '▼' : '▶'}</span>
      </div>

      {expanded && (
        <div className="mt-4 pt-4 border-t border-border">
          {log.old_value && (
            <div className="mb-3">
              <p className="text-sm font-medium text-foreground mb-1">Previous Value</p>
              <pre className="bg-muted p-2 rounded text-xs text-foreground overflow-x-auto">
                {JSON.stringify(log.old_value, null, 2)}
              </pre>
            </div>
          )}
          {log.new_value && (
            <div>
              <p className="text-sm font-medium text-foreground mb-1">New Value</p>
              <pre className="bg-muted p-2 rounded text-xs text-foreground overflow-x-auto">
                {JSON.stringify(log.new_value, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
