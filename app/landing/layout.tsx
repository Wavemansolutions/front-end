import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Minimal Topup Technologies - Enterprise Telecom & Travel Services',
  description: 'Complete telecom, travel, and lifestyle services platform',
}

export default function LandingLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <>{children}</>
}
