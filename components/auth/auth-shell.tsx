import { ReactNode } from 'react'
import { BrandLogo } from '@/components/brand-logo'

interface AuthShellProps {
  title: string
  description: string
  children: ReactNode
  asideTitle?: string
  asideDescription?: string
  highlights?: string[]
}

export function AuthShell({
  title,
  description,
  children,
  asideTitle = 'Professional bill payment made simple',
  asideDescription = 'Create your business account to manage airtime, data, electricity, cable TV, and digital payments from one secure dashboard.',
  highlights = [
    'Fast onboarding for businesses and resellers',
    'Secure wallet funding and transaction history',
    'Airtime, data, electricity, cable, and gift card support',
  ],
}: AuthShellProps) {
  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <div className="mx-auto grid min-h-screen max-w-7xl lg:grid-cols-[1.05fr_0.95fr]">
        <section className="relative hidden overflow-hidden border-r border-white/10 bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 lg:flex">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(59,130,246,0.18),transparent_35%),radial-gradient(circle_at_bottom_right,rgba(14,165,233,0.18),transparent_30%)]" />
          <div className="relative flex w-full flex-col justify-between p-10 xl:p-14">
            <div className="space-y-10">
              <BrandLogo href="/landing" size="lg" subtitle="Smart Bills • Airtime • Data" />

              <div className="max-w-xl space-y-5">
                <div className="inline-flex rounded-full border border-blue-400/30 bg-blue-500/10 px-4 py-1 text-xs font-medium uppercase tracking-[0.24em] text-blue-200">
                  Bill Payment Platform
                </div>
                <h2 className="text-4xl font-semibold leading-tight xl:text-5xl">
                  {asideTitle}
                </h2>
                <p className="text-lg leading-8 text-slate-300">{asideDescription}</p>
              </div>
            </div>

            <div className="grid gap-4">
              {highlights.map((item) => (
                <div key={item} className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
                  <div className="mt-1 flex h-6 w-6 items-center justify-center rounded-full bg-blue-500/20 text-sm text-blue-200">
                    ✓
                  </div>
                  <p className="text-sm leading-6 text-slate-200">{item}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="flex items-center justify-center px-4 py-8 sm:px-6 lg:px-10">
          <div className="w-full max-w-xl">
            <div className="mb-8 lg:hidden">
              <BrandLogo href="/landing" size="md" subtitle="Smart Bills • Airtime • Data" />
            </div>

            <div className="rounded-3xl border border-white/10 bg-slate-900/85 p-5 shadow-2xl shadow-blue-950/20 backdrop-blur sm:p-8">
              <div className="mb-8 space-y-3">
                <p className="text-sm font-medium uppercase tracking-[0.18em] text-blue-300">Create your account</p>
                <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">{title}</h1>
                <p className="max-w-lg text-sm leading-6 text-slate-400 sm:text-base">{description}</p>
              </div>
              {children}
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
