import { getMfaStatus } from '@/lib/supabase/mfa'
import { redirect } from 'next/navigation'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Admin Dashboard | Telecom',
  description: 'Admin panel for managing users, transactions, and services',
}

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const mfaAllowed = await getMfaStatus(supabase).then(s => s.allowed).catch(() => false)
  if (!mfaAllowed) redirect('/login')

  // Read admin membership with the server-only key. The authenticated
  // user is already established above, and this avoids RLS hiding the row.
  const adminClient = createAdminClient()
  const { data: adminUser, error } = await adminClient
    .from('admin_users')
    .select('role, is_active')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .maybeSingle()

  const normalizedRole = String(adminUser?.role || '')
    .trim()
    .toLowerCase()
    .replace(/-/g, '_')
    .replace(/^superadmin$/, 'super_admin')

  if (
    error ||
    !adminUser?.is_active ||
    !['super_admin', 'admin', 'moderator'].includes(normalizedRole)
  ) {
    redirect('/dashboard')
  }

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="w-64 border-r border-border bg-card p-6">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-foreground">Admin Panel</h1>
          <p className="text-sm text-muted-foreground capitalize">{normalizedRole}</p>
        </div>

        <nav className="space-y-2">
          {[
            { href: '/admin', label: 'Dashboard', icon: '📊' },
            { href: '/admin/users', label: 'Users', icon: '👥' },
            { href: '/admin/transactions', label: 'Transactions', icon: '💳' },
            { href: '/admin/wallets', label: 'Wallets', icon: '💰' },
            { href: '/admin/services', label: 'Services', icon: '⚙️' },
            { href: '/admin/giftcards', label: 'Giftcards', icon: '🎁' },
            { href: '/admin/data-packages', label: 'Data Packages', icon: '📶' },
            normalizedRole === 'super_admin' && { href: '/admin/roles', label: 'Roles', icon: '🔐' },
            { href: '/admin/audit-logs', label: 'Audit Logs', icon: '📋' },
          ]
            .filter(Boolean)
            .map((item: any) => (
              <a
                key={item.href}
                href={item.href}
                className="block rounded-lg px-4 py-2 text-foreground transition-colors hover:bg-muted"
              >
                <span className="mr-2">{item.icon}</span>
                {item.label}
              </a>
            ))}
        </nav>

        <div className="mt-8 border-t border-border pt-4">
          <a
            href="/dashboard"
            className="block rounded-lg px-4 py-2 text-sm text-foreground transition-colors hover:bg-muted"
          >
            ← Back to App
          </a>
        </div>
      </aside>

      <main className="flex-1 p-8">{children}</main>
    </div>
  )
}