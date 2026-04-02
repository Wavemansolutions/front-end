import { Suspense } from 'react'
import VerifyIdentityClient from './verify-identity-client'

export const metadata = {
  title: 'Verify Identity | Minimal Topup Technologies',
  description: 'Verify your identity with BVN.',
}

export default function VerifyIdentityPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-slate-950 px-4 py-10 text-white">
          <div className="mx-auto flex min-h-[80vh] max-w-2xl items-center justify-center">
            <div className="w-full rounded-3xl border border-slate-800 bg-slate-900 p-8 shadow-2xl text-slate-300">
              Loading verification page...
            </div>
          </div>
        </main>
      }
    >
      <VerifyIdentityClient />
    </Suspense>
  )
}
