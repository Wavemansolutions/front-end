import Link from 'next/link'

export const metadata = {
  title: 'Sign Up Successful | Minimal Topup Technologies',
  description: 'Your account registration was successful. Please check your email to confirm your account.',
}

export default function SignUpSuccessPage() {
  return (
    <main className="min-h-screen bg-slate-950 px-4 py-10 text-white">
      <div className="mx-auto flex min-h-[80vh] w-full max-w-2xl items-center justify-center">
        <div className="w-full rounded-3xl border border-slate-800 bg-slate-900/90 p-8 shadow-2xl sm:p-10">
          <div className="mb-8 flex items-center gap-4">
            <img src="/logo.png" alt="Minimal Topup Technologies" className="h-14 w-14 rounded-xl bg-white/5 object-contain p-1" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-cyan-400">Minimal Topup Technologies</p>
              <h1 className="mt-1 text-2xl font-bold sm:text-3xl">Registration successful</h1>
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-5">
            <p className="text-sm leading-7 text-slate-200 sm:text-base">Your account has been created successfully.</p>
            <p className="mt-3 text-sm leading-7 text-slate-300 sm:text-base">We have sent a confirmation link to your email address. Please open your inbox and click the verification link to activate your account.</p>
          </div>

          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            <Link href="/login" className="inline-flex items-center justify-center rounded-xl bg-cyan-600 px-4 py-3 text-sm font-medium text-white transition hover:bg-cyan-500">Go to login</Link>
            <Link href="/register" className="inline-flex items-center justify-center rounded-xl border border-slate-700 px-4 py-3 text-sm font-medium text-slate-200 transition hover:bg-slate-800">Back to registration</Link>
          </div>
        </div>
      </div>
    </main>
  )
}
