import { redirect } from 'next/navigation'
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
    redirect('/auth/login')
  }

  const { data: adminRole } = await supabase
    .from('admin_roles')
    .select('role')
    .eq('user_id', user.id)
    .maybeSingle()

  if (!adminRole?.role) {
    redirect('/dashboard')
  }

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="w-64 border-r border-border bg-card p-6">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-foreground">Admin Panel</h1>
          <p className="text-sm text-muted-foreground capitalize">{adminRole.role}</p>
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
            adminRole.role === 'super_admin' && { href: '/admin/roles', label: 'Roles', icon: '🔐' },
            { href: '/admin/audit-logs', label: 'Audit Logs', icon: '📋' },
          ]
            .filter(Boolean)
            .map((item: any) => (
              <a
                key={item.href}
                href={item.href}
                className="block px-4 py-2 rounded-lg text-foreground hover:bg-muted transition-colors"
              >
                <span className="mr-2">{item.icon}</span>
                {item.label}
              </a>
            ))}
        </nav>

        <div className="mt-8 border-t border-border pt-4">
          <a
            href="/dashboard"
            className="block px-4 py-2 rounded-lg text-foreground hover:bg-muted transition-colors text-sm"
          >
            ← Back to App
          </a>
        </div>
      </aside>

      <main className="flex-1 p-8">{children}</main>
    </div>
  )
}