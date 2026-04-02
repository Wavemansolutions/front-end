'use client'

import Link from 'next/link'

export default function ServiceBackButton() {
  return (
    <div className="mb-4 md:mb-6">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700"
      >
        <span className="text-base">←</span>
        <span>Back to Dashboard</span>
      </Link>
    </div>
  )
}