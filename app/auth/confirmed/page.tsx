import Link from 'next/link'
import { AuthShell } from '@/components/auth/auth-shell'
import { Button } from '@/components/ui/button'

export default function ConfirmedPage() {
  return (
    <AuthShell
      title="Email confirmed successfully"
      description="Your email address has been verified and your Minimal Topup Technologies account is now active."
      asideTitle="You are ready to start accepting and managing payments"
      asideDescription="Continue to your dashboard if you are already signed in, or go to the login page to access your account."
    >
      <div className="space-y-6">
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-sm leading-7 text-emerald-100">
          Your confirmation link worked correctly. You can now sign in and start using your professional bill payment dashboard.
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Button asChild className="h-11 rounded-2xl bg-blue-600 hover:bg-blue-700">
            <Link href="/dashboard">Open dashboard</Link>
          </Button>
          <Button asChild variant="outline" className="h-11 rounded-2xl border-white/10 bg-transparent text-white hover:bg-white/5">
            <Link href="/auth/login">Go to login</Link>
          </Button>
        </div>
      </div>
    </AuthShell>
  )
}
